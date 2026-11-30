import type { Confidence, Mapping } from "./types.ts";

type KnownMapping = Exclude<Mapping, "unknown">;

export interface HeaderCandidate {
  mapping: KnownMapping;
  offset: number;
}

/** Posições onde o cabeçalho interno costuma ficar, em cada mapeamento. */
export const HEADER_CANDIDATES: HeaderCandidate[] = [
  { mapping: "LoROM", offset: 0x7fc0 },
  { mapping: "HiROM", offset: 0xffc0 },
  { mapping: "ExLoROM", offset: 0x407fc0 },
  { mapping: "ExHiROM", offset: 0x40ffc0 },
];

/** Tamanho do cabeçalho interno que precisa caber dentro da ROM. */
const HEADER_LENGTH = 0x40;

const REGIONS: Record<number, string> = {
  0x00: "Japão",
  0x01: "América do Norte",
  0x02: "Europa",
  0x03: "Suécia/Escandinávia",
  0x06: "França",
  0x07: "Holanda",
  0x08: "Espanha",
  0x09: "Alemanha",
  0x0a: "Itália",
  0x0b: "China",
  0x0d: "Coreia",
};

export function regionName(code: number): string {
  return REGIONS[code] ?? "Desconhecida";
}

export function readU16(data: Uint8Array, offset: number): number {
  return data[offset] | (data[offset + 1] << 8);
}

/**
 * Decodifica o título (21 bytes). Reconhece ASCII e katakana de um byte
 * (JIS X 0201). Bytes fora disso viram "?" e o título é marcado como
 * não totalmente legível.
 */
export function decodeTitle(bytes: Uint8Array): {
  text: string;
  recognizedRatio: number;
} {
  let text = "";
  let recognized = 0;
  for (const b of bytes) {
    if (b >= 0x20 && b <= 0x7e) {
      text += String.fromCharCode(b);
      recognized++;
    } else if (b >= 0xa1 && b <= 0xdf) {
      text += String.fromCharCode(0xff61 + (b - 0xa1));
      recognized++;
    } else if (b === 0x00) {
      text += " ";
      recognized++;
    } else {
      text += "?";
    }
  }
  return { text: text.trim(), recognizedRatio: recognized / bytes.length };
}

/** O byte de modo de mapeamento do cabeçalho combina com o mapeamento? */
function mapModeMatches(mapping: KnownMapping, mapByte: number): boolean {
  if ((mapByte & 0xe0) !== 0x20) return false;
  const nibble = mapByte & 0x0f;
  switch (mapping) {
    case "LoROM":
    case "ExLoROM":
      return nibble === 0x0;
    case "HiROM":
      return nibble === 0x1;
    case "ExHiROM":
      return nibble === 0x5;
  }
}

export interface CandidateScore {
  candidate: HeaderCandidate;
  score: number;
  /** Tem ao menos uma evidência forte (checksum coerente ou modo de mapeamento). */
  strong: boolean;
  reasons: string[];
}

/** Pontua uma posição de cabeçalho. Devolve null se ela não cabe na ROM. */
export function scoreCandidate(
  data: Uint8Array,
  candidate: HeaderCandidate,
): CandidateScore | null {
  const off = candidate.offset;
  if (off + HEADER_LENGTH > data.length) return null;

  let score = 0;
  let strong = false;
  const reasons: string[] = [];

  const checksum = readU16(data, off + 0x1e);
  const complement = readU16(data, off + 0x1c);
  if ((checksum ^ complement) === 0xffff) {
    score += 8;
    strong = true;
    reasons.push("checksum e complemento gravados no cabeçalho são coerentes");
  }

  const mapByte = data[off + 0x15];
  if (mapModeMatches(candidate.mapping, mapByte)) {
    score += 4;
    strong = true;
    reasons.push(
      `byte de modo de mapeamento (0x${mapByte.toString(16).toUpperCase()}) é compatível com ${candidate.mapping}`,
    );
  }

  const title = decodeTitle(data.subarray(off, off + 21));
  const titlePoints = Math.round(title.recognizedRatio * 3);
  score += titlePoints;
  if (title.recognizedRatio === 1 && /[A-Za-z0-9]/.test(title.text)) {
    reasons.push("título legível");
  }

  const sizeByte = data[off + 0x17];
  if (sizeByte >= 0x07 && sizeByte <= 0x0d) {
    score += 1;
    const declared = (1 << sizeByte) * 1024;
    if (declared >= data.length / 2 && declared <= data.length * 2) {
      score += 2;
      reasons.push("tamanho declarado é compatível com o tamanho do arquivo");
    }
  }

  const resetVector = readU16(data, off + 0x3c);
  if (resetVector >= 0x8000) {
    score += 3;
    reasons.push("vetor de reset aponta para a área de código (≥ 0x8000)");
  }

  return { candidate, score, strong, reasons };
}

export interface HeaderSearch {
  best: CandidateScore | null;
  confidence: Confidence;
  warnings: string[];
}

/** Pontuação mínima para aceitar um cabeçalho como convincente. */
const MIN_SCORE = 8;

/** Procura o cabeçalho interno e avalia o quanto se pode confiar nele. */
export function findHeader(data: Uint8Array): HeaderSearch {
  const scored = HEADER_CANDIDATES.map((c) => scoreCandidate(data, c))
    .filter((s): s is CandidateScore => s !== null)
    .sort((a, b) => b.score - a.score);

  const best = scored[0];
  if (!best || !best.strong || best.score < MIN_SCORE) {
    return {
      best: null,
      confidence: "low",
      warnings: ["Nenhum cabeçalho convincente foi encontrado."],
    };
  }

  const second = scored[1];
  const margin = best.score - (second?.score ?? 0);
  const warnings: string[] = [];

  let confidence: Confidence = "low";
  if (best.score >= 14 && margin >= 4) confidence = "high";
  else if (best.score >= 11 && margin >= 2) confidence = "medium";

  if (second && margin <= 1) {
    warnings.push(
      `Mapeamentos candidatos com pontuações muito próximas (${best.candidate.mapping}: ${best.score}; ${second.candidate.mapping}: ${second.score}).`,
    );
  }

  return { best, confidence, warnings };
}
