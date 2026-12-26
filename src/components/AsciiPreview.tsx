import { Fragment, useMemo, useState } from "react";
import { CHAR_ASPECT_RATIO, groupRowRuns } from "../libs/asciiConverter";
import type { AsciiResult, AsciiSettings, SourceImage } from "../types/ascii";

interface AsciiPreviewProps {
  image: SourceImage | null;
  settings: AsciiSettings;
  result: AsciiResult | null;
  isLoading: boolean;
  error: string;
}

type PreviewScaleMode = "fit" | "actual";

const SVG_FONT_SIZE = 12;
const MONO_WIDTH_RATIO = 0.6;
const SVG_CHAR_WIDTH = SVG_FONT_SIZE * MONO_WIDTH_RATIO;
const SVG_LINE_HEIGHT = SVG_CHAR_WIDTH / CHAR_ASPECT_RATIO;
const SVG_PADDING = 16;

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

  const svgMetrics = useMemo(() => {
    if (!result) return null;
    const width = Math.ceil(result.columns * SVG_CHAR_WIDTH + SVG_PADDING * 2);
    const height = Math.ceil(
      result.lineCount * SVG_LINE_HEIGHT + SVG_PADDING * 2
    );
    return { width, height };
  }, [result]);

  console.log(result);

  return (
    <section
      aria-labelledby="preview-heading"
      className="flex min-h-[420px] flex-1 flex-col overflow-hidden rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--border-default)] px-4 py-2.5">
        <div className="flex items-baseline gap-3">
          <h2
            id="preview-heading"
            className="text-sm font-semibold text-[var(--text-primary)]"
          >
            ASCII Preview
          </h2>
          <span className="font-mono text-xs text-[var(--text-secondary)]">
            {result
              ? `${result.columns}x${result.lineCount}`
              : `${settings.columns} cols · ${settings.colorMode}`}
          </span>
        </div>

        {result && (
          <div
            role="group"
            aria-label="Preview zoom"
            className="inline-flex items-center gap-1"
          >
            <button
              type="button"
              aria-pressed={scaleMode === "fit"}
              onClick={() => setScaleMode("fit")}
              className={`min-h-11 rounded-[var(--radius-md)] border px-3 py-1.5 text-xs font-medium transition-colors active:opacity-85 ${scaleMode === "fit"
                  ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-on-primary)]"
                  : "border-[var(--border-default)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
                }`}
            >
              Fit
            </button>
            <button
              type="button"
              aria-pressed={scaleMode === "actual"}
              onClick={() => setScaleMode("actual")}
              className={`min-h-11 rounded-[var(--radius-md)] border px-3 py-1.5 text-xs font-medium transition-colors active:opacity-85 ${scaleMode === "actual"
                  ? "border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-on-primary)]"
                  : "border-[var(--border-default)] bg-[var(--bg-canvas)] text-[var(--text-primary)] hover:bg-[var(--bg-muted)]"
                }`}
            >
              100%
            </button>
          </div>
        )}
      </div>

      <div
        className={`flex min-w-0 flex-1 overflow-auto p-4 ${result
            ? "items-start justify-start bg-[var(--bg-canvas)]"
            : "flex-col items-center justify-center"
          }`}
      >
        {isLoading ? (
          <p role="status" className="text-sm text-[var(--text-secondary)]">
            Decoding source image...
          </p>
        ) : error ? (
          <div role="alert" className="max-w-md space-y-1 text-center">
            <p className="text-sm font-medium text-[var(--color-danger-text)]">
              Unable to load image
            </p>
            <p className="text-sm text-[var(--text-secondary)]">{error}</p>
          </div>
        ) : !image ? (
          <div className="max-w-md space-y-2 text-center">
            <p className="text-base font-medium text-[var(--text-primary)]">
              No image selected
            </p>
            <p className="text-sm text-[var(--text-secondary)]">
              Choose or drop a PNG, JPEG, WebP, or ICO file in the source panel
              to convert it into copyable ASCII characters.
            </p>
          </div>
        ) : settings.charset.length === 0 ? (
          <div role="status" className="max-w-md space-y-2 text-center">
            <p className="text-base font-medium text-[var(--text-primary)]">
              Character set is empty
            </p>
            <p className="text-sm text-[var(--text-secondary)]">
              Enter at least one character in Conversion Settings to render the
              ASCII preview.
            </p>
          </div>
        ) : result && svgMetrics ? (
          <svg
            width={svgMetrics.width}
            height={svgMetrics.height}
            viewBox={`0 0 ${svgMetrics.width} ${svgMetrics.height}`}
            aria-label="Generated ASCII art"
            style={
              scaleMode === "fit"
                ? {
                  width: "100%",
                  maxWidth: `${svgMetrics.width}px`,
                  height: "auto",
                }
                : {
                  width: `${svgMetrics.width}px`,
                  height: `${svgMetrics.height}px`,
                }
            }
            className="m-auto block shrink-0 select-text"
          >
            <rect
              width="100%"
              height="100%"
              fill="var(--bg-canvas)"
            />
            <text
              x={SVG_PADDING}
              y={SVG_PADDING}
              fill="var(--text-primary)"
              fontFamily="var(--font-mono)"
              fontSize={SVG_FONT_SIZE}
              style={{ whiteSpace: "pre" }}
            >
              {coloredRows
                ? coloredRows.map((runs, rowIndex) => (
                  <tspan
                    key={rowIndex}
                    x={SVG_PADDING}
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
        ) : (
          <div role="alert" className="max-w-md space-y-1 text-center">
            <p className="text-sm font-medium text-[var(--color-danger-text)]">
              Unable to convert image
            </p>
            <p className="text-sm text-[var(--text-secondary)]">
              Could not read pixel data from {image.name}. Choose another image
              file to try again.
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
