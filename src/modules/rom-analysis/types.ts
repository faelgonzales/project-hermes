/**
 * Tipos do módulo de análise de ROM (HTS-002).
 * Os identificadores ficam em inglês (RFC-0001); os textos mostrados ao
 * usuário (evidências, avisos e erros) ficam em português.
 */

export type Mapping = "LoROM" | "HiROM" | "ExLoROM" | "ExHiROM" | "unknown";

/** Situação do checksum, conforme o HTS-002. */
export type ChecksumStatus = "valid" | "inconsistent" | "not_verified";

export type Confidence = "high" | "medium" | "low";

/** Relatório de análise devolvido ao Hermes Core. */
export interface RomReport {
  /** Nome da ROM encontrada (dentro do ZIP, se for o caso). */
  fileName: string;
  /** Tamanho em bytes, sem o cabeçalho de cópia. */
  sizeBytes: number;
  hasCopierHeader: boolean;
  mapping: Mapping;
  /** Posição do cabeçalho interno, ou null quando não foi encontrado. */
  headerOffset: number | null;
  title: string;
  region: string;
  makerCode: string;
  /** Tamanho de ROM declarado no cabeçalho, em KB (null se inválido). */
  declaredRomSizeKb: number | null;
  storedChecksum: number | null;
  storedComplement: number | null;
  /** Checksum calculado sobre o conteúdo (null se não foi possível). */
  calculatedChecksum: number | null;
  checksumStatus: ChecksumStatus;
  confidence: Confidence;
  /** O que sustentou cada conclusão. */
  evidence: string[];
  /** Incoerências e limitações encontradas. */
  warnings: string[];
  /** Arquivos candidatos dentro do ZIP (vazio se o arquivo não era ZIP). */
  zipCandidates: string[];
}
