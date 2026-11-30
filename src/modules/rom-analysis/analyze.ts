import { calculateChecksum } from "./checksum.ts";
import { RomAnalysisError } from "./errors.ts";
import { extractRom } from "./extract.ts";
import { decodeTitle, findHeader, readU16, regionName } from "./header.ts";
import type { ChecksumStatus, RomReport } from "./types.ts";

/** Menor ROM que pode conter um cabeçalho interno (posição LoROM + 0x40). */
const MIN_ROM_BYTES = 0x8000;

const COPIER_HEADER_BYTES = 512;

function hex16(value: number): string {
  return `0x${value.toString(16).toUpperCase().padStart(4, "0")}`;
}

function readMakerCode(data: Uint8Array, headerOffset: number): string {
  const code = data[headerOffset + 0x1a];
  if (code === 0x33 && headerOffset >= 0x10) {
    // cabeçalho estendido: código da empresa em 2 caracteres ASCII
    const a = data[headerOffset - 0x10];
    const b = data[headerOffset - 0x0f];
    const printable = (c: number) => c >= 0x20 && c <= 0x7e;
    if (printable(a) && printable(b)) {
      return String.fromCharCode(a, b);
    }
  }
  return code.toString(16).toUpperCase().padStart(2, "0");
}

/**
 * Analisa o arquivo enviado pelo usuário (ZIP ou ROM sem compactação).
 * Só lê os bytes recebidos: nunca os altera (HTS-001, seção Segurança).
 */
export function analyzeRomBytes(fileName: string, input: Uint8Array): RomReport {
  const extracted = extractRom(fileName, input);
  const raw = extracted.bytes;

  const evidence: string[] = [];
  const warnings: string[] = [...extracted.warnings];

  if (extracted.zipCandidates.length > 0) {
    evidence.push(`ROM extraída do ZIP: ${extracted.fileName}`);
    if (extracted.zipCandidates.length > 1) {
      warnings.push(
        `O ZIP tinha mais de um candidato (${extracted.zipCandidates.join(", ")}); foi usado o maior.`,
      );
    }
  }

  // Cabeçalho de cópia: tamanho com resto 512 na divisão por 1024.
  const hasCopierHeader = raw.length % 1024 === COPIER_HEADER_BYTES;
  const data = hasCopierHeader ? raw.subarray(COPIER_HEADER_BYTES) : raw;
  if (hasCopierHeader) {
    evidence.push(
      "Cabeçalho de cópia de 512 bytes detectado (tamanho com resto 512 na divisão por 1024); ele foi ignorado na análise.",
    );
  }

  if (data.length < MIN_ROM_BYTES) {
    throw new RomAnalysisError(
      "rom_too_small",
      "O arquivo é pequeno demais para ser uma ROM de Super Nintendo.",
    );
  }

  const search = findHeader(data);
  warnings.push(...search.warnings);

  if (!search.best) {
    return {
      fileName: extracted.fileName,
      sizeBytes: data.length,
      hasCopierHeader,
      mapping: "unknown",
      headerOffset: null,
      title: "",
      region: "Desconhecida",
      makerCode: "",
      declaredRomSizeKb: null,
      storedChecksum: null,
      storedComplement: null,
      calculatedChecksum: null,
      checksumStatus: "not_verified",
      confidence: "low",
      evidence,
      warnings,
      zipCandidates: extracted.zipCandidates,
    };
  }

  const { candidate, score, reasons } = search.best;
  const off = candidate.offset;
  evidence.push(
    `Cabeçalho escolhido na posição 0x${off.toString(16).toUpperCase()} (${candidate.mapping}), pontuação ${score}.`,
  );
  for (const reason of reasons) {
    evidence.push(reason.charAt(0).toUpperCase() + reason.slice(1));
  }

  const storedChecksum = readU16(data, off + 0x1e);
  const storedComplement = readU16(data, off + 0x1c);
  const sizeByte = data[off + 0x17];
  const title = decodeTitle(data.subarray(off, off + 21));
  if (title.recognizedRatio < 1) {
    warnings.push(
      "O título contém bytes que não foram reconhecidos (aparecem como ?).",
    );
  }

  const calc = calculateChecksum(data, off);
  const complementOk = (storedChecksum ^ storedComplement) === 0xffff;
  let status: ChecksumStatus;

  if (calc.value === null) {
    status = "not_verified";
    warnings.push(
      `O tamanho ${data.length} bytes ainda não tem regra de cálculo de checksum implementada; o checksum não foi verificado.`,
    );
  } else if (calc.value === storedChecksum) {
    if (complementOk) {
      status = "valid";
      evidence.push(
        `Checksum calculado (${hex16(calc.value)}) confere com o gravado no cabeçalho.`,
      );
    } else {
      status = "inconsistent";
      warnings.push(
        "O checksum gravado confere com o calculado, mas o complemento gravado não combina com ele.",
      );
    }
    if (calc.mirrored) {
      warnings.push(
        "Foi usada a regra de espelhamento para tamanho que não é potência de dois; até agora essa regra foi conferida com uma única ROM real (1,5 MB).",
      );
    }
  } else if (calc.mirrored) {
    status = "not_verified";
    warnings.push(
      `O checksum calculado (${hex16(calc.value)}) difere do gravado (${hex16(storedChecksum)}), mas a regra de espelhamento ainda não foi validada com ROM real; a divergência não é conclusiva.`,
    );
  } else {
    status = "inconsistent";
    warnings.push(
      `O checksum calculado (${hex16(calc.value)}) difere do gravado no cabeçalho (${hex16(storedChecksum)}). Isso é comum em ROMs modificadas (traduções e hacks), cujo checksum não foi atualizado.`,
    );
  }

  return {
    fileName: extracted.fileName,
    sizeBytes: data.length,
    hasCopierHeader,
    mapping: candidate.mapping,
    headerOffset: off,
    title: title.text || "Sem título",
    region: regionName(data[off + 0x19]),
    makerCode: readMakerCode(data, off),
    declaredRomSizeKb:
      sizeByte >= 0x07 && sizeByte <= 0x0d ? 1 << sizeByte : null,
    storedChecksum,
    storedComplement,
    calculatedChecksum: calc.value,
    checksumStatus: status,
    confidence: search.confidence,
    evidence,
    warnings,
    zipCandidates: extracted.zipCandidates,
  };
}

/** Atalho para o navegador: lê um arquivo escolhido pelo usuário e o analisa. */
export async function analyzeFile(file: File): Promise<RomReport> {
  const bytes = new Uint8Array(await file.arrayBuffer());
  return analyzeRomBytes(file.name, bytes);
}
