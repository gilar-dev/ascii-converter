import { useEffect, useRef, useState } from "react";
import {
  buildExportFileName,
  copyAsciiText,
  downloadAsciiText,
  exportAsciiToPng,
} from "../libs/asciiExport";
import type { AsciiResult, ColorMode } from "../types/ascii";

type ExportFeedbackKind = "status" | "error";
type ExportButtonVariant = "secondary" | "primary";

interface ExportFeedback {
  target: AsciiResult;
  kind: ExportFeedbackKind;
  message: string;
}

interface AsciiExporterProps {
  result: AsciiResult | null;
  sourceName?: string;
  colorMode: ColorMode;
}

interface ExportStatusProps {
  result: AsciiResult | null;
  statusMessage: string;
  errorMessage: string;
}

interface ExportActionButtonProps {
  label: string;
  disabled: boolean;
  variant?: ExportButtonVariant;
  onClick: () => void;
}

interface ExportActionsProps {
  isDisabled: boolean;
  copied: boolean;
  isExportingPng: boolean;
  onCopy: () => void;
  onDownloadTxt: () => void;
  onDownloadPng: () => void;
}

const COPY_FEEDBACK_DURATION_MS = 2000;

const BUTTON_VARIANT_CLASSES: Record<ExportButtonVariant, string> = {
  secondary:
    "border border-default bg-canvas text-primary hover:bg-muted active:opacity-85 disabled:hover:bg-canvas",
  primary:
    "bg-primary text-on-primary hover:bg-primary-hover active:opacity-90 disabled:hover:bg-primary",
};

/**
 * Renders the Export section heading alongside contextual status, ready dimensions, or error alerts.
 * @param result Active ASCII result used to display output dimensions, or null when no image is loaded.
 * @param statusMessage Latest completion feedback (copied or downloaded filename) for the active result.
 * @param errorMessage Error text shown with role="alert" when clipboard or PNG export fails.
 */
function ExportStatus({
  result,
  statusMessage,
  errorMessage,
}: ExportStatusProps) {
  return (
    <div className="min-w-0">
      <h2 id="export-heading" className="text-sm font-semibold text-primary">
        Export
      </h2>
      {errorMessage ? (
        <p role="alert" className="text-xs text-danger-text">
          {errorMessage}
        </p>
      ) : (
        <p
          role="status"
          aria-live="polite"
          className="text-xs text-secondary"
        >
          {result === null
            ? "Upload an image to copy text or export .txt and .png files."
            : statusMessage ||
            `${result.columns}x${result.lineCount} characters ready to copy or export.`}
        </p>
      )}
    </div>
  );
}

/**
 * Renders a single accessible export action button with consistent 44px touch height and variant styling.
 * @param label Visible button text reflecting the action or active progress state.
 * @param disabled Disables interaction when no ASCII output is available or an export is running.
 * @param variant Visual emphasis ("secondary" for copy/.txt, "primary" for .png export).
 * @param onClick Callback executed when the button is activated.
 */
function ExportActionButton({
  label,
  disabled,
  variant = "secondary",
  onClick,
}: ExportActionButtonProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className={`min-h-11 rounded-md px-4 py-2 text-sm font-medium transition-colors disabled:opacity-50 ${BUTTON_VARIANT_CLASSES[variant]}`}
    >
      {label}
    </button>
  );
}

/**
 * Groups the Copy text, Download .txt, and Download .png action buttons in a responsive flex row.
 * @param isDisabled True when no AsciiResult exists, disabling all export actions.
 * @param copied True during the brief confirmation window after copying ASCII text.
 * @param isExportingPng True while offscreen PNG serialization is in progress to prevent duplicate clicks.
 * @param onCopy Handler that copies plain-text ASCII output to the clipboard.
 * @param onDownloadTxt Handler that triggers a .txt file download.
 * @param onDownloadPng Handler that renders ASCII to an on-demand canvas and downloads a .png file.
 */
function ExportActions({
  isDisabled,
  copied,
  isExportingPng,
  onCopy,
  onDownloadTxt,
  onDownloadPng,
}: ExportActionsProps) {
  return (
    <div className="flex flex-wrap items-center gap-2">
      <ExportActionButton
        label={copied ? "Copied" : "Copy text"}
        disabled={isDisabled}
        onClick={onCopy}
      />
      <ExportActionButton
        label="Download .txt"
        disabled={isDisabled}
        onClick={onDownloadTxt}
      />
      <ExportActionButton
        label={isExportingPng ? "Exporting .png..." : "Download .png"}
        disabled={isDisabled || isExportingPng}
        variant="primary"
        onClick={onDownloadPng}
      />
    </div>
  );
}

/**
 * Export toolbar coordinating clipboard copy, .txt download, and on-demand canvas .png export with live feedback.
 * @param result Converted ASCII output to export, or null when disabled.
 * @param sourceName Optional uploaded filename used to name downloaded .txt and .png files.
 * @param colorMode Active color mode forwarded to PNG export so monochrome vs. original colors match the preview.
 */
export default function AsciiExporter({
  result,
  sourceName,
  colorMode,
}: AsciiExporterProps) {
  // Scope copy and feedback states to the result reference so stale messages clear automatically when output changes.
  const [copiedFor, setCopiedFor] = useState<AsciiResult | null>(null);
  const [isExportingPng, setIsExportingPng] = useState(false);
  const [feedback, setFeedback] = useState<ExportFeedback | null>(null);
  const copyTimerRef = useRef<number | null>(null);

  const isDisabled = result === null;
  const copied = result !== null && copiedFor === result;
  const activeFeedback = result !== null && feedback?.target === result ? feedback : null;
  const statusMessage = activeFeedback?.kind === "status" ? activeFeedback.message : "";
  const errorMessage = activeFeedback?.kind === "error" ? activeFeedback.message : "";

  useEffect(() => {
    // Clear any pending copy-confirmation timer if the component unmounts early.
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
      }, COPY_FEEDBACK_DURATION_MS);
    } catch {
      setCopiedFor(null);
      setFeedback({
        target: result,
        kind: "error",
        message: "Could not access clipboard. Select and copy the characters directly from the preview."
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
      className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-default bg-surface px-4 py-3"
    >
      <ExportStatus
        result={result}
        statusMessage={statusMessage}
        errorMessage={errorMessage}
      />
      <ExportActions
        isDisabled={isDisabled}
        copied={copied}
        isExportingPng={isExportingPng}
        onCopy={handleCopy}
        onDownloadTxt={handleDownloadTxt}
        onDownloadPng={handleDownloadPng}
      />
    </section>
  );
}
