import type {
  AsciiCell,
  AsciiResult,
  AsciiRun,
  AsciiSettings,
  SourceImage,
} from "../types/ascii";

export const CHAR_ASPECT_RATIO = 0.55;

const ALPHA_TRANSPARENT_THRESHOLD = 16;

export type AsciiConverter = (image: SourceImage, settings: AsciiSettings) => AsciiResult | null;

interface AsciiDimensionsResult {
  columns: number;
  rows: number;
}

/**
 * Clamps a value to the range [0, 255].
 * @param value number to clamp
 * @returns clamped value
 */
function clampByte(value: number): number {
  if (value <= 0) return 0;
  if (value >= 255) return 255;
  return Math.round(value);
}

/**
 * Calculates the dimensions of ASCII art.
 * @param imageWidth source image width
 * @param imageHeight source image height
 * @param columns number of columns
 * @returns dimensions of ASCII art
 */
export function calculateAsciiDimensions(imageWidth: number, imageHeight: number, columns: number): AsciiDimensionsResult {
  const safeColumns = Math.max(1, Math.round(columns));
  if (imageWidth <= 0 || imageHeight <= 0) {
    // Fallback for invalid image dimensions
    return { columns: safeColumns, rows: 1 };
  }

  // Calculated rows based on image and character aspect ratio
  const rows = Math.max(1, Math.round((imageHeight / imageWidth) * safeColumns * CHAR_ASPECT_RATIO));
  return { columns: safeColumns, rows };
}

/**
 * Adjusts the contrast and brightness of a color channel.
 * @param value value to adjust
 * @param brightnessOffset brightness offset
 * @param contrastFactor contrast factor
 * @returns adjusted value
 */
export function adjustChannel(value: number, brightnessOffset: number, contrastFactor: number): number {
  return clampByte(contrastFactor * (value + brightnessOffset - 128) + 128);
}

/**
 * Get contrast factor from contrast value.
 * @param contrast contrast setting
 * @returns contrast factor
 */
export function getContrastFactor(contrast: number): number {
  const scaled = (Math.max(-100, Math.min(100, contrast)) / 100) * 255;
  return (259 * (scaled + 255)) / (255 * (259 - scaled));
}

export function convertPixelDataToAscii(
  pixels: Uint8ClampedArray,
  columns: number,
  lineCount: number,
  settings: AsciiSettings
): AsciiResult | null {
  const chars = Array.from(settings.charset);
  if (chars.length === 0 || columns <= 0 || lineCount <= 0) {
    return null;
  }

  const brightnessOffset = (settings.brightness / 100) * 255;
  const contrastFactor = getContrastFactor(settings.contrast);
  const lastCharIndex = chars.length - 1;
  const useOriginalColor = settings.colorMode === "original";
  const rows: AsciiCell[][] = new Array(lineCount);
  const lines: string[] = new Array(lineCount);

  for (let y = 0; y < lineCount; y++) {
    const row: AsciiCell[] = new Array(columns);
    let line = "";

    for (let x = 0; x < columns; x++) {
      const offset = (y * columns + x) * 4;
      const alpha = pixels[offset + 3];

      // Leave fully transparent pixels blank regardless of invert setting.
      if (alpha < ALPHA_TRANSPARENT_THRESHOLD) {
        row[x] = { char: " " };
        line += " ";
        continue;
      }

      const r = adjustChannel(pixels[offset], brightnessOffset, contrastFactor);
      const g = adjustChannel(pixels[offset + 1], brightnessOffset, contrastFactor);
      const b = adjustChannel(pixels[offset + 2], brightnessOffset, contrastFactor);

      // Rec. 709 perceived luminance, blended with the background for semi-transparent pixels.
      const rawLuminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const alphaRatio = alpha / 255;
      const backdropLuminance = settings.invert ? 0 : 255;
      const blendedLuminance =
        rawLuminance * alphaRatio + backdropLuminance * (1 - alphaRatio);
      const mappedLuminance = settings.invert
        ? 255 - blendedLuminance
        : blendedLuminance;

      const charIndex =
        lastCharIndex === 0
          ? 0
          : Math.round((mappedLuminance / 255) * lastCharIndex);
      const char = chars[charIndex];

      if (useOriginalColor && char !== " ") {
        row[x] = { char, color: `rgb(${r}, ${g}, ${b})` };
      } else {
        row[x] = { char };
      }
      line += char;
    }

    rows[y] = row;
    lines[y] = line;
  }

  return {
    text: lines.join("\n"),
    rows,
    columns,
    lineCount,
  };
}

export function groupRowRuns(row: AsciiCell[]): AsciiRun[] {
  if (row.length === 0) return [];

  const runs: AsciiRun[] = [];
  let currentColor = row[0].color;
  let currentText = row[0].char;

  for (let i = 1; i < row.length; i++) {
    const cell = row[i];
    if (cell.color === currentColor) {
      currentText += cell.char;
    } else {
      runs.push(
        currentColor !== undefined
          ? { text: currentText, color: currentColor }
          : { text: currentText }
      );
      currentColor = cell.color;
      currentText = cell.char;
    }
  }

  runs.push(
    currentColor !== undefined
      ? { text: currentText, color: currentColor }
      : { text: currentText }
  );

  return runs;
}

export const convertImageToAscii: AsciiConverter = (image, settings) => {
  if (settings.charset.length === 0) {
    return null;
  }

  const { columns, rows } = calculateAsciiDimensions(
    image.width,
    image.height,
    settings.columns
  );

  const canvas = document.createElement("canvas");
  canvas.width = columns;
  canvas.height = rows;

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) {
    return null;
  }

  ctx.clearRect(0, 0, columns, rows);
  ctx.drawImage(image.element, 0, 0, columns, rows);

  try {
    const { data } = ctx.getImageData(0, 0, columns, rows);
    return convertPixelDataToAscii(data, columns, rows, settings);
  } catch {
    return null;
  }
};
