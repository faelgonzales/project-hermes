/**
 * Gera ROMs SINTÉTICAS para teste (não são jogos reais): conteúdo
 * pseudoaleatório fixo, com um cabeçalho interno montado à mão.
 * O checksum é calculado aqui de forma independente do módulo, montando
 * explicitamente a ROM espelhada quando o tamanho não é potência de dois.
 */

export type SpecMapping = "LoROM" | "HiROM" | "ExHiROM";

export interface RomSpec {
  mapping: SpecMapping;
  sizeBytes: number;
  title?: string | number[];
  region?: number;
  /** Escreve um checksum errado no cabeçalho. */
  corruptChecksum?: boolean;
  /** Escreve um complemento que não combina com o checksum. */
  corruptComplement?: boolean;
}

const OFFSETS: Record<SpecMapping, number> = {
  LoROM: 0x7fc0,
  HiROM: 0xffc0,
  ExHiROM: 0x40ffc0,
};

const MAP_BYTES: Record<SpecMapping, number> = {
  LoROM: 0x20,
  HiROM: 0x21,
  ExHiROM: 0x25,
};

/** Gerador pseudoaleatório simples e fixo (sempre produz a mesma sequência). */
export function pseudoRandomBytes(length: number, seed = 12345): Uint8Array {
  const out = new Uint8Array(length);
  let state = seed >>> 0;
  for (let i = 0; i < length; i++) {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
    out[i] = state >>> 24;
  }
  return out;
}

function sizeByteFor(sizeBytes: number): number {
  let n = 0;
  while (1 << n < sizeBytes / 1024) n++;
  return n;
}

/** Soma da ROM "esticada" até a próxima potência de dois, montada à mão. */
function referenceSum(rom: Uint8Array): number {
  let power = 1;
  while (power * 2 < rom.length) power *= 2;
  let padded = rom;
  if (rom.length !== power && rom.length !== 1) {
    const full = power * 2;
    padded = new Uint8Array(full);
    padded.set(rom, 0);
    const tail = rom.subarray(power);
    for (let pos = power; pos < full; pos += tail.length) {
      padded.set(tail.subarray(0, Math.min(tail.length, full - pos)), pos);
    }
  }
  let total = 0;
  for (const b of padded) total += b;
  return total & 0xffff;
}

export function makeRom(spec: RomSpec): Uint8Array {
  const rom = pseudoRandomBytes(spec.sizeBytes);
  const off = OFFSETS[spec.mapping];

  const title = spec.title ?? `TESTE ${spec.mapping}`;
  const titleBytes = new Uint8Array(21).fill(0x20);
  if (typeof title === "string") {
    for (let i = 0; i < Math.min(21, title.length); i++) {
      titleBytes[i] = title.charCodeAt(i);
    }
  } else {
    titleBytes.set(title.slice(0, 21));
  }
  rom.set(titleBytes, off);

  rom[off + 0x15] = MAP_BYTES[spec.mapping];
  rom[off + 0x16] = 0x00;
  rom[off + 0x17] = sizeByteFor(spec.sizeBytes);
  rom[off + 0x18] = 0x00;
  rom[off + 0x19] = spec.region ?? 0x01;
  rom[off + 0x1a] = 0x01;
  rom[off + 0x1b] = 0x00;
  rom[off + 0x3c] = 0x00;
  rom[off + 0x3d] = 0x80;

  // campo de checksum durante o cálculo: complemento FFFF, checksum 0000
  rom[off + 0x1c] = 0xff;
  rom[off + 0x1d] = 0xff;
  rom[off + 0x1e] = 0x00;
  rom[off + 0x1f] = 0x00;
  const checksum = referenceSum(rom);

  let stored = checksum;
  let complement = checksum ^ 0xffff;
  if (spec.corruptChecksum) stored = (checksum + 1) & 0xffff;
  if (spec.corruptComplement) complement = (complement + 1) & 0xffff;
  rom[off + 0x1c] = complement & 0xff;
  rom[off + 0x1d] = complement >> 8;
  rom[off + 0x1e] = stored & 0xff;
  rom[off + 0x1f] = stored >> 8;
  return rom;
}

/** Acrescenta um cabeçalho de cópia de 512 bytes à frente da ROM. */
export function withCopierHeader(rom: Uint8Array): Uint8Array {
  const out = new Uint8Array(rom.length + 512);
  out.set(rom, 512);
  return out;
}
