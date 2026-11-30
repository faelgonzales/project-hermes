import { unzipSync } from "fflate";
import { RomAnalysisError } from "./errors.ts";

/** Limite de tamanho de uma ROM (16 MiB). ROMs de SNES ficam bem abaixo disso. */
export const MAX_ROM_BYTES = 16 * 1024 * 1024;

/** Tamanho extra tolerado para o cabeçalho de cópia. */
const COPIER_HEADER_BYTES = 512;

const ROM_EXTENSIONS = [".sfc", ".smc", ".swc", ".fig", ".bin", ".rom"];

export interface ExtractedRom {
  fileName: string;
  bytes: Uint8Array;
  zipCandidates: string[];
  warnings: string[];
}

/** Um ZIP é reconhecido pelo conteúdo (assinatura), e não pela extensão. */
export function isZip(bytes: Uint8Array): boolean {
  if (bytes.length < 4 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) return false;
  const kind = (bytes[2] << 8) | bytes[3];
  // 0x0304 = arquivo local, 0x0506 = ZIP vazio, 0x0708 = ZIP dividido
  return kind === 0x0304 || kind === 0x0506 || kind === 0x0708;
}

function baseName(path: string): string {
  return path.split("/").pop() ?? path;
}

function hasRomExtension(name: string): boolean {
  const lower = name.toLowerCase();
  return ROM_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

/**
 * Recebe o arquivo enviado pelo usuário e devolve os bytes da ROM.
 * Nunca altera os bytes recebidos.
 */
export function extractRom(fileName: string, input: Uint8Array): ExtractedRom {
  if (input.length === 0) {
    throw new RomAnalysisError("empty_file", "O arquivo enviado está vazio.");
  }

  if (!isZip(input)) {
    if (input.length > MAX_ROM_BYTES + COPIER_HEADER_BYTES) {
      throw new RomAnalysisError(
        "file_too_large",
        "O arquivo é grande demais para ser processado no navegador.",
      );
    }
    return { fileName, bytes: input, zipCandidates: [], warnings: [] };
  }

  const tooLarge: string[] = [];
  let entries: Record<string, Uint8Array>;
  try {
    entries = unzipSync(input, {
      filter: (file) => {
        if (file.originalSize > MAX_ROM_BYTES + COPIER_HEADER_BYTES) {
          tooLarge.push(file.name);
          return false;
        }
        return true;
      },
    });
  } catch {
    throw new RomAnalysisError(
      "invalid_zip",
      "O arquivo ZIP está inválido ou corrompido.",
    );
  }

  const usable = Object.entries(entries).filter(
    ([name, data]) =>
      !name.endsWith("/") &&
      !name.startsWith("__MACOSX") &&
      data.length > 0,
  );

  if (usable.length === 0) {
    if (tooLarge.length > 0) {
      throw new RomAnalysisError(
        "file_too_large",
        "O arquivo dentro do ZIP é grande demais para ser processado no navegador.",
      );
    }
    throw new RomAnalysisError(
      "no_rom_in_zip",
      "Nenhum arquivo utilizável foi encontrado dentro do ZIP.",
    );
  }

  const bySizeDesc = (a: [string, Uint8Array], b: [string, Uint8Array]) =>
    b[1].length - a[1].length;

  const known = usable.filter(([name]) => hasRomExtension(name)).sort(bySizeDesc);
  const warnings: string[] = [];

  if (known.length > 0) {
    const [name, bytes] = known[0];
    return {
      fileName: baseName(name),
      bytes,
      zipCandidates: known.map(([n]) => baseName(n)),
      warnings,
    };
  }

  const fallback = [...usable].sort(bySizeDesc);
  warnings.push(
    "Nenhum arquivo do ZIP tem extensão de ROM conhecida; foi usado o maior arquivo.",
  );
  const [name, bytes] = fallback[0];
  return {
    fileName: baseName(name),
    bytes,
    zipCandidates: fallback.map(([n]) => baseName(n)),
    warnings,
  };
}
