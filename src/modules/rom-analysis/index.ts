/**
 * Módulo de análise de ROM (HTS-002).
 * Este é o único ponto de entrada: outros módulos só devem importar daqui.
 */
export { analyzeFile, analyzeRomBytes } from "./analyze.ts";
export { RomAnalysisError } from "./errors.ts";
export type { RomAnalysisErrorCode } from "./errors.ts";
export type {
  ChecksumStatus,
  Confidence,
  Mapping,
  RomReport,
} from "./types.ts";
