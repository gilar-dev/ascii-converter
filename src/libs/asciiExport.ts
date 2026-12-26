import type { AsciiResult, ColorMode } from "../types/ascii";
import { CHAR_ASPECT_RATIO, groupRowRuns } from "./asciiConverter";

const EXPORT_FONT_FAMILY =
  '"JetBrains Mono", "Fira Code", ui-monospace, SFMono-Regular, monospace';
const BASE_FONT_SIZE = 16;
const BASE_PADDING = 24;
const MAX_PNG_DIMENSION = 4096;

export interface PngExportOptions {
  sourceName?: string;
  colorMode: ColorMode;
  backgroundColor?: string;
  textColor?: string;
}

export function buildExportFileName(
  sourceName: string | undefined,
  extension: "txt" | "png"
): string {
  const trimmed = sourceName?.trim() ?? "";
  const withoutExt = trimmed.replace(/\.[^/.]+$/, "");
  const sanitized = withoutExt
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  const base = sanitized ? `${sanitized}-ascii` : "ascii-art";
  return `${base}.${extension}`;
}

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

export async function copyAsciiText(text: string): Promise<void> {
  if (navigator.clipboard?.writeText) {
    await navigator.clipboard.writeText(text);
    return;
  }

  const textarea = document.createElement("textarea");
  textarea.value = text;
  textarea.setAttribute("readonly", "");
  textarea.style.position = "fixed";
  textarea.style.opacity = "0";
  document.body.appendChild(textarea);
  textarea.select();

  try {
    const copied = document.execCommand("copy");
    if (!copied) {
      throw new Error("Copy command was rejected.");
    }
  } finally {
    textarea.remove();
  }
}

export function downloadAsciiText(
  result: AsciiResult,
  sourceName?: string
): void {
  const blob = new Blob([result.text], { type: "text/plain;charset=utf-8" });
  triggerBlobDownload(blob, buildExportFileName(sourceName, "txt"));
}

function resolveThemeColors(
  backgroundColor?: string,
  textColor?: string
): { bg: string; fg: string } {
  const rootStyles = getComputedStyle(document.documentElement);
  const bg =
    backgroundColor ||
    rootStyles.getPropertyValue("--bg-canvas").trim() ||
    "#FFFFFF";
  const fg =
    textColor ||
    rootStyles.getPropertyValue("--text-primary").trim() ||
    "#0F172A";
  return { bg, fg };
}

export function renderAsciiToCanvas(
  result: AsciiResult,
  options: PngExportOptions
): HTMLCanvasElement {
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Unable to initialize 2D canvas for PNG export.");
  }

  const { bg, fg } = resolveThemeColors(
    options.backgroundColor,
    options.textColor
  );

  ctx.font = `${BASE_FONT_SIZE}px ${EXPORT_FONT_FAMILY}`;
  const measuredCharWidth = ctx.measureText("M").width || BASE_FONT_SIZE * 0.6;
  const baseLineHeight = measuredCharWidth / CHAR_ASPECT_RATIO;

  const rawWidth = result.columns * measuredCharWidth + BASE_PADDING * 2;
  const rawHeight = result.lineCount * baseLineHeight + BASE_PADDING * 2;

  const preferredScale = Math.min(window.devicePixelRatio || 1, 2);
  const maxScale = Math.min(
    MAX_PNG_DIMENSION / Math.max(rawWidth, 1),
    MAX_PNG_DIMENSION / Math.max(rawHeight, 1),
    preferredScale
  );
  const scale = Math.max(0.25, maxScale);

  canvas.width = Math.max(1, Math.ceil(rawWidth * scale));
  canvas.height = Math.max(1, Math.ceil(rawHeight * scale));

  ctx.scale(scale, scale);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, rawWidth, rawHeight);

  ctx.font = `${BASE_FONT_SIZE}px ${EXPORT_FONT_FAMILY}`;
  ctx.textBaseline = "top";

  const useOriginalColor = options.colorMode === "original";

  for (let rowIndex = 0; rowIndex < result.rows.length; rowIndex++) {
    const y = BASE_PADDING + rowIndex * baseLineHeight;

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
      x += run.text.length * measuredCharWidth;
    }
  }

  return canvas;
}

export async function exportAsciiToPng(
  result: AsciiResult,
  options: PngExportOptions
): Promise<void> {
  const canvas = renderAsciiToCanvas(result, options);

  const blob = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((output) => {
      if (output) {
        resolve(output);
      } else {
        reject(new Error("Could not generate PNG image."));
      }
    }, "image/png");
  });

  triggerBlobDownload(blob, buildExportFileName(options.sourceName, "png"));
}
