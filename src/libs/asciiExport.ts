import type { AsciiResult, ColorMode } from "../types/ascii";
import { CHAR_ASPECT_RATIO, groupRowRuns } from "./asciiConverter";

const EXPORT_FONT_FAMILY = '"JetBrains Mono", "Fira Code", ui-monospace, SFMono-Regular, monospace';
const BASE_FONT_SIZE = 16;
const BASE_PADDING = 24;
const MAX_PNG_DIMENSION = 4096;

export interface PngExportOptions {
  sourceName?: string;
  colorMode: ColorMode;
  backgroundColor?: string;
  textColor?: string;
}

/**
 * Builds a filesystem-safe export filename derived from the source image name.
 * Falls back to "ascii-art.<extension>" when the input name is empty or strips to nothing.
 * @param srcName Original uploaded filename (optional); any existing file extension is removed.
 * @param extension Target output file extension ("txt" or "png").
 * @returns Sanitized filename in the form "<name>-ascii.<extension>" or "ascii-art.<extension>".
 */
export function buildExportFileName(srcName: string | undefined, extension: "txt" | "png"): string {
  const trimmedSrcName = srcName?.trim() ?? "";
  // Strip the original extension, collapse unsafe characters into hyphens, and trim edge hyphens.
  const trimmedExt = trimmedSrcName.replace(/\.[^/.]+$/, "");
  const sanitizedName = trimmedExt.replace(/[^a-zA-Z0-9._-]+/g, "-");
  const cleanedName = sanitizedName.replace(/^-+|-+$/g, "");
  const base = cleanedName ? `${cleanedName}-ascii` : "ascii-art";
  return `${base}.${extension}`;
}

/**
 * Initiates a browser file download from an in-memory Blob via a temporary anchor element.
 * @param blob Encoded file payload to download.
 * @param fileName Suggested download filename including extension.
 */
function triggerBlobDownload(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");

  link.href = url;
  link.download = fileName;

  document.body.appendChild(link);
  link.click();
  link.remove();

  // Defer revocation so the browser starts the download before the URL expires.
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Writes plain-text ASCII output to the system clipboard using the async Clipboard API.
 * @param text Multi-line ASCII string (AsciiResult.text) to copy.
 * @returns Resolves once copied; rejects with an Error if clipboard access is denied or unavailable.
 */
export async function copyAsciiText(text: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(text);
  } catch { throw new Error("Failed to copy to clipboard."); }
}

/**
 * Packages ASCII output as UTF-8 plain text and triggers a .txt file download.
 * @param result Converted ASCII result whose text property is written to the file.
 * @param sourceName Optional source image filename used to derive the output name.
 */
export function downloadAsciiText(result: AsciiResult, sourceName?: string): void {
  const blob = new Blob([result.text], { type: "text/plain;charset=utf-8" });
  triggerBlobDownload(blob, buildExportFileName(sourceName, "txt"));
}

/**
 * Resolves foreground and background colors for PNG rendering from overrides, computed document theme colors, or light defaults.
 * Reads computed color/backgroundColor instead of raw custom properties so CSS light-dark() resolves for canvas 2D.
 * @param textColor Explicit foreground color override; falls back to document color then "#0F172A".
 * @param bgColor Explicit background color override; falls back to document backgroundColor then "#FFFFFF".
 * @returns Resolved color pair ({ fg, bg }) matching the active Light or Dark theme.
 */
function resolveThemeColors(textColor?: string, bgColor?: string): { fg: string; bg: string } {
  const rootStyles = getComputedStyle(document.documentElement);
  const fg = textColor || rootStyles.color.trim() || "#0F172A";
  const bg = bgColor || rootStyles.backgroundColor.trim() || "#FFFFFF";
  return { fg, bg };
}

/**
 * Renders an AsciiResult onto a fresh offscreen HTMLCanvasElement on demand for PNG export.
 * Scales up to 2x on HiDPI screens while clamping output dimensions to MAX_PNG_DIMENSION.
 * @param result Converted ASCII rows and grid dimensions to draw.
 * @param options Export settings controlling colorMode and optional background/text color overrides.
 * @returns Populated HTMLCanvasElement ready for PNG serialization via toBlob.
 */
export function renderAsciiToCanvas(result: AsciiResult, options: PngExportOptions): HTMLCanvasElement {
  const canvas = document.createElement("canvas");

  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to initialize 2D canvas for PNG export.");

  const { fg, bg } = resolveThemeColors(options.textColor, options.backgroundColor);
  const exportFont = `${BASE_FONT_SIZE}px ${EXPORT_FONT_FAMILY}`;
  ctx.font = exportFont;
  const measuredCharWidth = ctx.measureText("M").width || BASE_FONT_SIZE * 0.6;
  const baseLineHeight = measuredCharWidth / CHAR_ASPECT_RATIO;

  const rawWidth = result.columns * measuredCharWidth + BASE_PADDING * 2;
  const rawHeight = result.lineCount * baseLineHeight + BASE_PADDING * 2;

  const preferredScale = Math.min(window.devicePixelRatio || 1, 2);
  const maxScale = Math.min(MAX_PNG_DIMENSION / Math.max(rawWidth, 1), MAX_PNG_DIMENSION / Math.max(rawHeight, 1), preferredScale);
  const scale = Math.max(0.25, maxScale);
  const useOriginalColor = options.colorMode === "original";

  // Resizing the canvas resets 2D context state.
  canvas.width = Math.max(1, Math.ceil(rawWidth * scale));
  canvas.height = Math.max(1, Math.ceil(rawHeight * scale));

  // Apply scale and baseline to 2D context state.
  ctx.scale(scale, scale);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, rawWidth, rawHeight);
  ctx.font = exportFont;
  ctx.textBaseline = "top";

  for (let rowIndex = 0; rowIndex < result.rows.length; rowIndex++) {
    const y = BASE_PADDING + rowIndex * baseLineHeight;

    // Draw each monochrome row in a single fillText call; colored rows draw grouped runs instead.
    if (!useOriginalColor) {
      ctx.fillStyle = fg;
      const lineText = result.rows[rowIndex].map((cell) => cell.char).join("");
      ctx.fillText(lineText, BASE_PADDING, y);
      continue;
    }

    const runs = groupRowRuns(result.rows[rowIndex]);
    let x = BASE_PADDING;
    for (const run of runs) {
      ctx.fillStyle = run.color ?? fg;
      ctx.fillText(run.text, x, y);
      x += ctx.measureText(run.text).width;
    }
  }

  return canvas;
}

/**
 * Serializes the rendered ASCII canvas to a PNG Blob and triggers a .png file download.
 * @param result Converted ASCII output to rasterize.
 * @param options Export settings including sourceName, colorMode, and optional theme color overrides.
 * @returns Resolves after triggering the download; rejects if canvas initialization or PNG encoding fails.
 */
export async function exportAsciiToPng(result: AsciiResult, options: PngExportOptions): Promise<void> {
  const canvas = renderAsciiToCanvas(result, options);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((output) => {
      if (output) resolve(output);
      else reject(new Error("Could not generate PNG image."));
    }, "image/png");
  });

  triggerBlobDownload(blob, buildExportFileName(options.sourceName, "png"));
}