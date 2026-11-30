export type RomAnalysisErrorCode =
  | "empty_file"
  | "invalid_zip"
  | "no_rom_in_zip"
  | "file_too_large"
  | "rom_too_small";

/** Erro do módulo de análise, sempre com mensagem clara em português. */
export class RomAnalysisError extends Error {
  readonly code: RomAnalysisErrorCode;

  constructor(code: RomAnalysisErrorCode, message: string) {
    super(message);
    this.name = "RomAnalysisError";
    this.code = code;
  }
}
