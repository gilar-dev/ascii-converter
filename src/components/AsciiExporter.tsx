import { useEffect, useRef, useState } from "react";
import {
  buildExportFileName,
  copyAsciiText,
  downloadAsciiText,
  exportAsciiToPng,
} from "../libs/asciiExport";
import type { AsciiResult, ColorMode } from "../types/ascii";

interface AsciiExporterProps {
  result: AsciiResult | null;
  sourceName?: string;
  colorMode: ColorMode;
}

export default function AsciiExporter({
  result,
  sourceName,
  colorMode,
}: AsciiExporterProps) {
  const [copiedFor, setCopiedFor] = useState<AsciiResult | null>(null);
  const [isExportingPng, setIsExportingPng] = useState(false);
  const [feedback, setFeedback] = useState<{
    target: AsciiResult;
    kind: "status" | "error";
    message: string;
  } | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const isDisabled = result === null;
  const copied = result !== null && copiedFor === result;
  const activeFeedback =
    result !== null && feedback?.target === result ? feedback : null;
  const statusMessage =
    activeFeedback?.kind === "status" ? activeFeedback.message : "";
  const errorMessage =
    activeFeedback?.kind === "error" ? activeFeedback.message : "";

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

  const handleCopy = async () => {
    if (!result) return;

    try {
      await copyAsciiText(result.text);
      setCopiedFor(result);
      setFeedback({
        target: result,
        kind: "status",
        message: "Copied ASCII text to clipboard.",
      });
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
      copyTimerRef.current = window.setTimeout(() => {
        setCopiedFor(null);
        copyTimerRef.current = null;
      }, 2000);
    } catch {
      setCopiedFor(null);
      setFeedback({
        target: result,
        kind: "error",
        message:
          "Could not access clipboard. Select and copy the characters directly from the preview.",
      });
    }
  };

  const handleDownloadTxt = () => {
    if (!result) return;
    downloadAsciiText(result, sourceName);
    setFeedback({
      target: result,
      kind: "status",
      message: `Downloaded ${buildExportFileName(sourceName, "txt")}.`,
    });
  };

  const handleDownloadPng = async () => {
    if (!result || isExportingPng) return;
    setIsExportingPng(true);

    try {
      await exportAsciiToPng(result, { sourceName, colorMode });
      setFeedback({
        target: result,
        kind: "status",
        message: `Downloaded ${buildExportFileName(sourceName, "png")}.`,
      });
    } catch {
      setFeedback({
        target: result,
        kind: "error",
        message: "Could not export PNG image. Try lowering the column count.",
      });
    } finally {
      setIsExportingPng(false);
    }
  };

  return (
    <section
      aria-labelledby="export-heading"
      className="flex flex-wrap items-center justify-between gap-3 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] px-4 py-3"
    >
      <div className="min-w-0">
        <h2
          id="export-heading"
          className="text-sm font-semibold text-[var(--text-primary)]"
        >
          Export
        </h2>
        {errorMessage ? (
          <p role="alert" className="text-xs text-[var(--color-danger-text)]">
            {errorMessage}
          </p>
        ) : (
          <p
            role="status"
            aria-live="polite"
            className="text-xs text-[var(--text-secondary)]"
          >
            {isDisabled
              ? "Upload an image to copy text or export .txt and .png files."
              : statusMessage ||
                `${result.columns}x${result.lineCount} characters ready to copy or export.`}
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleCopy}
          disabled={isDisabled}
          className="min-h-11 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-canvas)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-muted)] active:opacity-85 disabled:opacity-50 disabled:hover:bg-[var(--bg-canvas)]"
        >
          {copied ? "Copied" : "Copy text"}
        </button>
        <button
          type="button"
          onClick={handleDownloadTxt}
          disabled={isDisabled}
          className="min-h-11 rounded-[var(--radius-md)] border border-[var(--border-default)] bg-[var(--bg-canvas)] px-4 py-2 text-sm font-medium text-[var(--text-primary)] transition-colors hover:bg-[var(--bg-muted)] active:opacity-85 disabled:opacity-50 disabled:hover:bg-[var(--bg-canvas)]"
        >
          Download .txt
        </button>
        <button
          type="button"
          onClick={handleDownloadPng}
          disabled={isDisabled || isExportingPng}
          className="min-h-11 rounded-[var(--radius-md)] bg-[var(--color-primary)] px-4 py-2 text-sm font-medium text-[var(--color-on-primary)] transition-colors hover:bg-[var(--color-primary-hover)] active:opacity-90 disabled:opacity-50 disabled:hover:bg-[var(--color-primary)]"
        >
          {isExportingPng ? "Exporting .png..." : "Download .png"}
        </button>
      </div>
    </section>
  );
}
