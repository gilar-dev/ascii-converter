import { Fragment, useMemo, useState } from "react";
import { CHAR_ASPECT_RATIO, groupRowRuns } from "../libs/asciiConverter";
import type {
  AsciiResult,
  AsciiRun,
  AsciiSettings,
  SourceImage,
} from "../types/ascii";

type PreviewScaleMode = "fit" | "actual";

interface SvgMetrics {
  width: number;
  height: number;
}

interface AsciiPreviewProps {
  image: SourceImage | null;
  settings: AsciiSettings;
  result: AsciiResult | null;
  isLoading: boolean;
  error: string;
}

interface PreviewZoomControlsProps {
  scaleMode: PreviewScaleMode;
  onScaleModeChange: (mode: PreviewScaleMode) => void;
}

interface PreviewStateMessageProps {
  title: string;
  description: string;
  tone?: "neutral" | "danger";
  role?: "status" | "alert";
}

interface AsciiSvgOutputProps {
  coloredRows: AsciiRun[][] | null;
  monochromeLines: string[] | null;
  metrics: SvgMetrics;
  scaleMode: PreviewScaleMode;
}

const SVG_FONT_SIZE = 12;
const MONO_WIDTH_RATIO = 0.6;
const SVG_CHAR_WIDTH = SVG_FONT_SIZE * MONO_WIDTH_RATIO;
const SVG_LINE_HEIGHT = SVG_CHAR_WIDTH / CHAR_ASPECT_RATIO;
const SVG_PADDING = 16;

const SCALE_MODES: { value: PreviewScaleMode; label: string }[] = [
  { value: "fit", label: "Fit" },
  { value: "actual", label: "100%" },
];

/**
 * Renders the Fit vs. 100% zoom toggle group in the preview header.
 * @param scaleMode Active zoom mode used to highlight the pressed button via aria-pressed.
 * @param onScaleModeChange Callback fired with the selected PreviewScaleMode when toggled.
 */
function PreviewZoomControls({
  scaleMode,
  onScaleModeChange,
}: PreviewZoomControlsProps) {
  return (
    <div
      role="group"
      aria-label="Preview zoom"
      className="inline-flex items-center gap-1"
    >
      {SCALE_MODES.map((mode) => (
        <button
          key={mode.value}
          type="button"
          aria-pressed={scaleMode === mode.value}
          onClick={() => onScaleModeChange(mode.value)}
          className={`min-h-11 rounded-md border px-3 py-1.5 text-xs font-medium transition-colors active:opacity-85 ${scaleMode === mode.value
            ? "border-primary bg-primary text-on-primary"
            : "border-default bg-canvas text-primary hover:bg-muted"
            }`}
        >
          {mode.label}
        </button>
      ))}
    </div>
  );
}

/**
 * Displays centered feedback for non-ASCII preview states (empty image, empty charset, or errors).
 * @param title Short heading summarizing the current state.
 * @param description Supporting explanation or next step for the user.
 * @param tone Visual emphasis for the heading ("neutral" for guidance, "danger" for errors).
 * @param role Optional ARIA live role ("status" for info updates, "alert" for errors).
 */
function PreviewStateMessage({
  title,
  description,
  tone = "neutral",
  role,
}: PreviewStateMessageProps) {
  const isDanger = tone === "danger";

  return (
    <div
      role={role}
      className={`max-w-md text-center ${isDanger ? "space-y-1" : "space-y-2"}`}
    >
      <p
        className={
          isDanger
            ? "text-sm font-medium text-danger-text"
            : "text-base font-medium text-primary"
        }
      >
        {title}
      </p>
      <p className="text-sm text-secondary">{description}</p>
    </div>
  );
}

/**
 * Renders selectable, copyable ASCII lines inside an SVG <text> element using ordered <tspan> rows.
 * @param coloredRows Run-length grouped colored segments per row when colorMode is "original", or null.
 * @param monochromeLines Plain text lines split by newline when colorMode is "monochrome", or null.
 * @param metrics Intrinsic SVG width and height computed from columns, lineCount, and padding.
 * @param scaleMode Controls whether the SVG scales to fit the viewport ("fit") or displays at 1:1 ("actual").
 */
function AsciiSvgOutput({
  coloredRows,
  monochromeLines,
  metrics,
  scaleMode,
}: AsciiSvgOutputProps) {
  // Cap fit width at natural metrics.width so narrow outputs do not stretch past 12px glyphs.
  const svgStyle =
    scaleMode === "fit"
      ? {
        width: "100%",
        maxWidth: `${metrics.width}px`,
        height: "auto",
      }
      : {
        width: `${metrics.width}px`,
        height: `${metrics.height}px`,
      };

  return (
    <svg
      width={metrics.width}
      height={metrics.height}
      viewBox={`0 0 ${metrics.width} ${metrics.height}`}
      aria-label="Generated ASCII art"
      style={svgStyle}
      className="m-auto block shrink-0 select-text text-primary"
    >
      <text
        x={SVG_PADDING}
        y={SVG_PADDING}
        fill="currentColor"
        fontFamily="var(--font-mono)"
        fontSize={SVG_FONT_SIZE}
        style={{ whiteSpace: "pre" }}
      >
        {coloredRows
          ? coloredRows.map((runs, rowIndex) => (
            <tspan
              key={rowIndex}
              x={SVG_PADDING}
              // Offset by 0.85 line height to align default alphabetic baselines cleanly across browsers.
              y={SVG_PADDING + (rowIndex + 0.85) * SVG_LINE_HEIGHT}
            >
              {runs.map((run, runIndex) =>
                run.color ? (
                  <tspan key={runIndex} fill={run.color}>
                    {run.text}
                  </tspan>
                ) : (
                  <Fragment key={runIndex}>{run.text}</Fragment>
                )
              )}
              {/* Keep trailing newlines between rows so drag-selecting preserves line breaks on copy. */}
              {rowIndex < coloredRows.length - 1 ? "\n" : null}
            </tspan>
          ))
          : monochromeLines?.map((line, rowIndex) => (
            <tspan
              key={rowIndex}
              x={SVG_PADDING}
              y={SVG_PADDING + (rowIndex + 0.85) * SVG_LINE_HEIGHT}
            >
              {line}
              {rowIndex < monochromeLines.length - 1 ? "\n" : null}
            </tspan>
          ))}
      </text>
    </svg>
  );
}

/**
 * Main preview workspace showing live copyable SVG ASCII output, zoom controls, and loading/empty/error states.
 * @param image Currently loaded source image, or null when no file is selected.
 * @param settings Active conversion settings used for metadata display, color mode, and empty-charset checks.
 * @param result Converted ASCII output ready for rendering, or null when unavailable.
 * @param isLoading True while the source image is being decoded.
 * @param error Load or validation error message to display when image loading fails.
 */
export default function AsciiPreview({
  image,
  settings,
  result,
  isLoading,
  error,
}: AsciiPreviewProps) {
  const [scaleMode, setScaleMode] = useState<PreviewScaleMode>("fit");

  const coloredRows = useMemo(() => {
    if (!result || settings.colorMode !== "original") return null;
    return result.rows.map((row) => groupRowRuns(row));
  }, [result, settings.colorMode]);

  const monochromeLines = useMemo(() => {
    if (!result || settings.colorMode === "original") return null;
    return result.text.split("\n");
  }, [result, settings.colorMode]);

  const svgMetrics = useMemo<SvgMetrics | null>(() => {
    if (!result) return null;
    const width = Math.ceil(result.columns * SVG_CHAR_WIDTH + SVG_PADDING * 2);
    const height = Math.ceil(
      result.lineCount * SVG_LINE_HEIGHT + SVG_PADDING * 2
    );
    return { width, height };
  }, [result]);

  const renderStageContent = () => {
    if (isLoading) {
      return (
        <p role="status" className="text-sm text-secondary">
          Decoding source image...
        </p>
      );
    }

    if (error) {
      return (
        <PreviewStateMessage
          title="Unable to load image"
          description={error}
          tone="danger"
          role="alert"
        />
      );
    }

    if (!image) {
      return (
        <PreviewStateMessage
          title="No image selected"
          description="Choose or drop a PNG, JPEG, WebP, or ICO file in the source panel to convert it into copyable ASCII characters."
        />
      );
    }

    if (settings.charset.length === 0) {
      return (
        <PreviewStateMessage
          title="Character set is empty"
          description="Enter at least one character in Conversion Settings to render the ASCII preview."
          role="status"
        />
      );
    }

    if (result && svgMetrics) {
      return (
        <AsciiSvgOutput
          coloredRows={coloredRows}
          monochromeLines={monochromeLines}
          metrics={svgMetrics}
          scaleMode={scaleMode}
        />
      );
    }

    return (
      <PreviewStateMessage
        title="Unable to convert image"
        description={`Could not read pixel data from ${image.name}. Choose another image file to try again.`}
        tone="danger"
        role="alert"
      />
    );
  };

  return (
    <section
      aria-labelledby="preview-heading"
      className="flex min-h-105 flex-1 flex-col overflow-hidden rounded-lg border border-default bg-surface"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-default px-4 py-2.5">
        <div className="flex items-baseline gap-3">
          <h2
            id="preview-heading"
            className="text-sm font-semibold text-primary"
          >
            ASCII Preview
          </h2>
          <span className="font-mono text-xs text-secondary">
            {result
              ? `${result.columns}x${result.lineCount}`
              : `${settings.columns} cols · ${settings.colorMode}`}
          </span>
        </div>

        {result && (
          <PreviewZoomControls
            scaleMode={scaleMode}
            onScaleModeChange={setScaleMode}
          />
        )}
      </div>

      <div
        className={`flex min-w-0 flex-1 overflow-auto p-4 ${result
          ? "items-start justify-start bg-canvas"
          : "flex-col items-center justify-center"
          }`}
      >
        {renderStageContent()}
      </div>
    </section>
  );
}