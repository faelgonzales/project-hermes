import { useRef, useState } from "react";
import type { DragEvent } from "react";
import { analyzeFile, RomAnalysisError } from "./modules/rom-analysis/index.ts";
import type { RomReport } from "./modules/rom-analysis/index.ts";
import "./App.css";

/**
 * Página de teste do módulo de análise de ROM (HTS-002).
 * Roda inteira no navegador: a ROM não é enviada a nenhum servidor.
 * Seguindo a RFC-0002, só aparece como executado o que foi executado de verdade.
 */

const ACCEPTED = ".zip,.sfc,.smc,.swc,.fig,.bin,.rom";

const NOT_IMPLEMENTED = [
  "Extração de textos",
  "Tradução",
  "Ponteiros e reconstrução da ROM",
  "Geração de patch",
  "Validação em emulador",
];

const MAPPING_LABEL: Record<RomReport["mapping"], string> = {
  LoROM: "LoROM",
  HiROM: "HiROM",
  ExLoROM: "ExLoROM",
  ExHiROM: "ExHiROM",
  unknown: "Desconhecido",
};

const CHECKSUM_LABEL: Record<RomReport["checksumStatus"], string> = {
  valid: "Válido",
  inconsistent: "Inconsistente",
  not_verified: "Não verificado",
};

const CONFIDENCE_LABEL: Record<RomReport["confidence"], string> = {
  high: "Confiança alta",
  medium: "Confiança média",
  low: "Confiança baixa",
};

function hex16(value: number | null): string {
  if (value === null) return "—";
  return `0x${value.toString(16).toUpperCase().padStart(4, "0")}`;
}

function formatSize(bytes: number): string {
  const kb = bytes / 1024;
  return `${kb.toLocaleString("pt-BR", { maximumFractionDigits: 1 })} KB (${bytes.toLocaleString("pt-BR")} bytes)`;
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div className="field">
      <dt>{label}</dt>
      <dd>{value}</dd>
    </div>
  );
}

function Badge({ tone, children }: { tone: string; children: string }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

function App() {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [report, setReport] = useState<RomReport | null>(null);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  async function handleFile(file: File) {
    setBusy(true);
    setError("");
    setReport(null);
    setCopied(false);
    try {
      setReport(await analyzeFile(file));
    } catch (e) {
      setError(
        e instanceof RomAnalysisError
          ? e.message
          : "Não foi possível analisar o arquivo.",
      );
    } finally {
      setBusy(false);
    }
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) void handleFile(file);
  }

  async function copyReport() {
    if (!report) return;
    try {
      await navigator.clipboard.writeText(JSON.stringify(report, null, 2));
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  const analysisStatus = busy
    ? "analisando"
    : report
      ? "executada"
      : error
        ? "falhou"
        : "aguardando uma ROM";

  return (
    <main className="page">
      <header className="header">
        <p className="eyebrow">Projeto Hermes · v0.2.0</p>
        <h1>Análise de ROM</h1>
        <p className="lead">
          Página de teste do módulo de análise (HTS-002). A ROM é lida apenas
          neste navegador e não é enviada a nenhum servidor.
        </p>
      </header>

      <div
        className={`drop ${dragging ? "drop-active" : ""}`}
        onDragOver={(e) => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={onDrop}
      >
        <p className="drop-title">Arraste uma ROM de SNES aqui</p>
        <p className="drop-hint">
          Formatos: ZIP, .sfc, .smc, .swc, .fig, .bin ou .rom
        </p>
        <button
          type="button"
          className="button"
          disabled={busy}
          onClick={() => inputRef.current?.click()}
        >
          {busy ? "Analisando…" : "Escolher arquivo"}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept={ACCEPTED}
          className="visually-hidden"
          aria-label="Escolher arquivo de ROM"
          onChange={(e) => {
            const file = e.target.files?.[0];
            e.target.value = "";
            if (file) void handleFile(file);
          }}
        />
      </div>

      {error ? (
        <p className="alert" role="alert">
          {error}
        </p>
      ) : null}

      <section className="card" aria-label="Etapas do processamento">
        <h2>Etapas</h2>
        <ul className="stages">
          <li>
            <span>Análise de ROM</span>
            <Badge tone={report ? "ok" : error ? "bad" : "idle"}>
              {analysisStatus}
            </Badge>
          </li>
          {NOT_IMPLEMENTED.map((name) => (
            <li key={name} className="stage-off">
              <span>{name}</span>
              <Badge tone="off">não implementado</Badge>
            </li>
          ))}
        </ul>
      </section>

      {report ? (
        <section className="card" aria-label="Relatório da análise">
          <h2>Relatório</h2>
          <p className="file-name">{report.fileName}</p>

          <div className="badges">
            <Badge tone={report.mapping === "unknown" ? "bad" : "ok"}>
              {MAPPING_LABEL[report.mapping]}
            </Badge>
            <Badge
              tone={
                report.confidence === "high"
                  ? "ok"
                  : report.confidence === "medium"
                    ? "warn"
                    : "bad"
              }
            >
              {CONFIDENCE_LABEL[report.confidence]}
            </Badge>
            <Badge
              tone={
                report.checksumStatus === "valid"
                  ? "ok"
                  : report.checksumStatus === "inconsistent"
                    ? "bad"
                    : "warn"
              }
            >
              {`Checksum: ${CHECKSUM_LABEL[report.checksumStatus]}`}
            </Badge>
          </div>

          <dl className="fields">
            <Field label="Título" value={report.title || "—"} />
            <Field label="Região" value={report.region} />
            <Field label="Tamanho" value={formatSize(report.sizeBytes)} />
            <Field
              label="Cabeçalho de cópia"
              value={report.hasCopierHeader ? "Sim (512 bytes)" : "Não"}
            />
            <Field
              label="Posição do cabeçalho interno"
              value={
                report.headerOffset === null
                  ? "—"
                  : `0x${report.headerOffset.toString(16).toUpperCase()}`
              }
            />
            <Field label="Código da empresa" value={report.makerCode || "—"} />
            <Field
              label="Tamanho declarado"
              value={
                report.declaredRomSizeKb === null
                  ? "—"
                  : `${report.declaredRomSizeKb.toLocaleString("pt-BR")} KB`
              }
            />
            <Field
              label="Checksum gravado"
              value={hex16(report.storedChecksum)}
            />
            <Field
              label="Checksum calculado"
              value={hex16(report.calculatedChecksum)}
            />
          </dl>

          {report.warnings.length > 0 ? (
            <div className="notes notes-warn">
              <h3>Avisos</h3>
              <ul>
                {report.warnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </div>
          ) : null}

          {report.evidence.length > 0 ? (
            <div className="notes">
              <h3>Evidências</h3>
              <ul>
                {report.evidence.map((ev) => (
                  <li key={ev}>{ev}</li>
                ))}
              </ul>
            </div>
          ) : null}

          <details className="raw">
            <summary>Relatório completo (JSON)</summary>
            <pre>{JSON.stringify(report, null, 2)}</pre>
          </details>
          <button type="button" className="button button-ghost" onClick={copyReport}>
            {copied ? "Copiado" : "Copiar relatório"}
          </button>
        </section>
      ) : null}

      <footer className="footer">
        Este módulo ainda não foi validado com ROMs reais (ver
        docs/testes/TESTES.md).
      </footer>
    </main>
  );
}

export default App;
