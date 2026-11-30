import assert from "node:assert/strict";
import { test } from "node:test";
import { zipSync } from "fflate";
import {
  analyzeRomBytes,
  RomAnalysisError,
} from "../../src/modules/rom-analysis/index.ts";
import {
  makeRom,
  pseudoRandomBytes,
  withCopierHeader,
} from "./helpers.ts";

const KB = 1024;
const MB = 1024 * 1024;

function errorWithCode(code: string) {
  return (e: unknown) => e instanceof RomAnalysisError && e.code === code;
}

test("LoROM de 256 KB: mapeamento, título, região e checksum válido", () => {
  const rom = makeRom({ mapping: "LoROM", sizeBytes: 256 * KB });
  const r = analyzeRomBytes("teste.sfc", rom);
  assert.equal(r.mapping, "LoROM");
  assert.equal(r.headerOffset, 0x7fc0);
  assert.equal(r.title, "TESTE LoROM");
  assert.equal(r.region, "América do Norte");
  assert.equal(r.declaredRomSizeKb, 256);
  assert.equal(r.checksumStatus, "valid");
  assert.equal(r.calculatedChecksum, r.storedChecksum);
  assert.equal(r.confidence, "high");
  assert.equal(r.hasCopierHeader, false);
  assert.equal(r.sizeBytes, 256 * KB);
});

test("HiROM de 512 KB", () => {
  const rom = makeRom({ mapping: "HiROM", sizeBytes: 512 * KB });
  const r = analyzeRomBytes("teste.sfc", rom);
  assert.equal(r.mapping, "HiROM");
  assert.equal(r.headerOffset, 0xffc0);
  assert.equal(r.checksumStatus, "valid");
  assert.equal(r.confidence, "high");
});

test("ExHiROM de 8 MB", () => {
  const rom = makeRom({ mapping: "ExHiROM", sizeBytes: 8 * MB });
  const r = analyzeRomBytes("teste.sfc", rom);
  assert.equal(r.mapping, "ExHiROM");
  assert.equal(r.headerOffset, 0x40ffc0);
  assert.equal(r.checksumStatus, "valid");
});

test("Cabeçalho de cópia de 512 bytes é detectado e ignorado", () => {
  const rom = makeRom({ mapping: "LoROM", sizeBytes: 256 * KB });
  const r = analyzeRomBytes("teste.smc", withCopierHeader(rom));
  assert.equal(r.hasCopierHeader, true);
  assert.equal(r.sizeBytes, 256 * KB);
  assert.equal(r.mapping, "LoROM");
  assert.equal(r.checksumStatus, "valid");
});

test("Checksum gravado errado é inconsistente", () => {
  const rom = makeRom({
    mapping: "LoROM",
    sizeBytes: 256 * KB,
    corruptChecksum: true,
  });
  const r = analyzeRomBytes("teste.sfc", rom);
  assert.equal(r.checksumStatus, "inconsistent");
  assert.notEqual(r.calculatedChecksum, r.storedChecksum);
});

test("HiROM com checksum quebrado ainda é reconhecida pelo byte de modo de mapeamento", () => {
  const rom = makeRom({
    mapping: "HiROM",
    sizeBytes: 512 * KB,
    corruptChecksum: true,
  });
  const r = analyzeRomBytes("teste.sfc", rom);
  assert.equal(r.mapping, "HiROM");
  assert.equal(r.checksumStatus, "inconsistent");
  assert.ok(r.evidence.some((e) => e.includes("modo de mapeamento")));
  assert.notEqual(r.confidence, "high");
});

test("Complemento que não combina com o checksum é inconsistente", () => {
  const rom = makeRom({
    mapping: "LoROM",
    sizeBytes: 256 * KB,
    corruptComplement: true,
  });
  const r = analyzeRomBytes("teste.sfc", rom);
  assert.equal(r.checksumStatus, "inconsistent");
});

test("Checksum conferido à mão (aritmética feita fora do código)", () => {
  // ROM de 256 KB toda zerada, exceto:
  //  - título: 21 espaços (21 x 0x20 = 672)
  //  - modo de mapeamento 0x20 (32), tamanho 0x08 (8)
  //  - região 0x01 (1), código da empresa 0x01 (1)
  //  - vetor de reset 0x8000 (byte alto 0x80 = 128)
  //  - campo de checksum: complemento FFFF + checksum 0000 = 255 + 255 = 510
  // Soma: 672 + 32 + 8 + 1 + 1 + 128 + 510 = 1352 = 0x0548
  const rom = new Uint8Array(256 * KB);
  const off = 0x7fc0;
  rom.fill(0x20, off, off + 21);
  rom[off + 0x15] = 0x20;
  rom[off + 0x17] = 0x08;
  rom[off + 0x19] = 0x01;
  rom[off + 0x1a] = 0x01;
  rom[off + 0x3d] = 0x80;
  const r = analyzeRomBytes("manual.sfc", rom);
  assert.equal(r.mapping, "LoROM");
  assert.equal(r.calculatedChecksum, 1352);
});

test("Título com katakana de um byte é decodificado", () => {
  const rom = makeRom({
    mapping: "LoROM",
    sizeBytes: 256 * KB,
    title: [0xb1, 0xb2, 0x20, 0x41],
  });
  const r = analyzeRomBytes("teste.sfc", rom);
  assert.equal(r.title, "ｱｲ A");
});

test("Bytes de título não reconhecidos geram aviso", () => {
  const rom = makeRom({
    mapping: "LoROM",
    sizeBytes: 256 * KB,
    title: [0x41, 0x42, 0x90, 0x43],
  });
  const r = analyzeRomBytes("teste.sfc", rom);
  assert.match(r.title, /\?/);
  assert.ok(r.warnings.some((w) => w.includes("título")));
});

test("Dados aleatórios: mapeamento desconhecido, confiança baixa, sem chute", () => {
  const r = analyzeRomBytes("lixo.bin", pseudoRandomBytes(256 * KB, 777));
  assert.equal(r.mapping, "unknown");
  assert.equal(r.confidence, "low");
  assert.equal(r.checksumStatus, "not_verified");
  assert.equal(r.headerOffset, null);
  assert.ok(r.warnings.some((w) => w.includes("cabeçalho convincente")));
});

test("Tamanho 384 KB (potência de dois + resto em potência de dois): espelhamento", () => {
  const rom = makeRom({ mapping: "LoROM", sizeBytes: 384 * KB });
  const r = analyzeRomBytes("teste.sfc", rom);
  assert.equal(r.checksumStatus, "valid");
  assert.ok(r.warnings.some((w) => w.includes("espelhamento")));
});

test("Divergência em tamanho espelhado não é dada como inconsistente", () => {
  const rom = makeRom({
    mapping: "LoROM",
    sizeBytes: 384 * KB,
    corruptChecksum: true,
  });
  const r = analyzeRomBytes("teste.sfc", rom);
  assert.equal(r.checksumStatus, "not_verified");
});

test("Tamanho 448 KB sem regra de checksum: não verificado, nunca válido", () => {
  const rom = makeRom({ mapping: "LoROM", sizeBytes: 448 * KB });
  const r = analyzeRomBytes("teste.sfc", rom);
  assert.equal(r.mapping, "LoROM");
  assert.equal(r.checksumStatus, "not_verified");
  assert.equal(r.calculatedChecksum, null);
});

test("ZIP e arquivo cru dão o mesmo resultado", () => {
  const rom = makeRom({ mapping: "HiROM", sizeBytes: 512 * KB });
  const raw = analyzeRomBytes("jogo.sfc", rom);
  const zipped = analyzeRomBytes(
    "jogo.zip",
    zipSync({ "jogo.sfc": rom, "leiame.txt": new Uint8Array([1, 2, 3]) }),
  );
  assert.equal(zipped.mapping, raw.mapping);
  assert.equal(zipped.title, raw.title);
  assert.equal(zipped.calculatedChecksum, raw.calculatedChecksum);
  assert.equal(zipped.checksumStatus, raw.checksumStatus);
  assert.equal(zipped.fileName, "jogo.sfc");
  assert.deepEqual(zipped.zipCandidates, ["jogo.sfc"]);
});

test("ZIP com mais de um candidato informa quais existiam", () => {
  const big = makeRom({ mapping: "HiROM", sizeBytes: 512 * KB });
  const small = makeRom({ mapping: "LoROM", sizeBytes: 256 * KB });
  const r = analyzeRomBytes(
    "pacote.zip",
    zipSync({ "pasta/grande.sfc": big, "pequena.bin": small }),
  );
  assert.equal(r.fileName, "grande.sfc");
  assert.deepEqual(r.zipCandidates, ["grande.sfc", "pequena.bin"]);
  assert.ok(r.warnings.some((w) => w.includes("mais de um candidato")));
});

test("A ROM original nunca é alterada", () => {
  const rom = makeRom({ mapping: "LoROM", sizeBytes: 256 * KB });
  const copy = rom.slice();
  analyzeRomBytes("teste.sfc", rom);
  analyzeRomBytes("teste.smc", withCopierHeader(rom));
  assert.deepEqual(rom, copy);
});

test("Erro: arquivo vazio", () => {
  assert.throws(
    () => analyzeRomBytes("vazio.sfc", new Uint8Array(0)),
    errorWithCode("empty_file"),
  );
});

test("Erro: ZIP vazio", () => {
  assert.throws(
    () => analyzeRomBytes("vazio.zip", zipSync({})),
    errorWithCode("no_rom_in_zip"),
  );
});

test("Erro: ZIP corrompido", () => {
  const zip = zipSync({ "a.sfc": pseudoRandomBytes(1000) });
  const broken = zip.slice(0, 40);
  assert.throws(
    () => analyzeRomBytes("quebrado.zip", broken),
    errorWithCode("invalid_zip"),
  );
});

test("Erro: ROM pequena demais", () => {
  assert.throws(
    () => analyzeRomBytes("pequena.sfc", pseudoRandomBytes(1000)),
    errorWithCode("rom_too_small"),
  );
});

test("Erro: arquivo grande demais", () => {
  assert.throws(
    () => analyzeRomBytes("enorme.sfc", new Uint8Array(17 * MB)),
    errorWithCode("file_too_large"),
  );
});
