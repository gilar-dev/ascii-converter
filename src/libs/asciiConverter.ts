import type {
  SourceImage,
  AsciiSettings,
  AsciiDimensions,
  AsciiCell,
  AsciiRun,
  AsciiResult
} from "../types/ascii";

export const CHAR_ASPECT_RATIO = 0.55;
const ALPHA_TRANSPARENT_THRESHOLD = 18;

/**
 * Clamps and rounds a numeric channel value into the 8-bit [0, 255] byte range.
 * @param value Raw channel number that may exceed [0, 255] after brightness or contrast math.
 * @returns Integer value clamped to [0, 255].
 */
export function clampByte(value: number): number {
  if (value <= 0) return 0;
  if (value >= 255) return 255;
  return Math.round(value);
}

/**
 * Applies brightness shift before scaling contrast around the 128 mid-gray pivot.
 * Shifting brightness first keeps it usable as a threshold control at max contrast.
 * @param value Original 8-bit RGB channel value in [0, 255].
 * @param brightnessOffset Byte-scaled brightness shift in [-255, 255], derived from (brightness / 100) * 255.
 * @param contrastFactor Non-linear contrast multiplier produced by getContrastFactor.
 * @returns Adjusted 8-bit channel integer clamped to [0, 255].
 */
export function adjustChannel(value: number, brightnessOffset: number, contrastFactor: number): number {
  return clampByte(contrastFactor * (value + brightnessOffset - 128) + 128);
}

/**
 * Maps a [-100, 100] contrast slider value to a non-linear multiplier (0 at -100, 1 at 0, 129.5 at +100).
 * Uses 259 in the denominator to avoid division by zero when contrast reaches +100.
 * @param contrast Contrast slider setting in [-100, 100]; out-of-range values are clamped.
 * @returns Non-negative contrast multiplier in [0, 129.5].
 */
export function getContrastFactor(contrast: number): number {
  const scaled = (Math.max(-100, Math.min(100, contrast)) / 100) * 255;
  return (259 * (scaled + 255)) / (255 * (259 - scaled));
}

/**
 * Computes the character grid dimensions while preserving the source image's visual proportions.
 * Falls back to a single row when source dimensions are invalid.
 * @param imageWidth Natural width of the source image in pixels.
 * @param imageHeight Natural height of the source image in pixels.
 * @param columns Requested character width; rounded and clamped to at least 1.
 * @returns Character grid dimensions ({ columns, rows }) compensated by CHAR_ASPECT_RATIO.
 */
export function calculateAsciiDimensions(imageWidth: number, imageHeight: number, columns: number): AsciiDimensions {
  const safeColumns = Math.max(1, Math.round(columns));
  if (imageWidth <= 0 || imageHeight <= 0) {
    return { columns: safeColumns, rows: 1 }
  }

  const rows = Math.max(1, Math.round((imageHeight / imageWidth) * safeColumns * CHAR_ASPECT_RATIO));
  return { columns: safeColumns, rows }
}

/**
 * Converts flat RGBA pixel data (4 bytes per pixel) into ASCII text and a 2D cell grid.
 * Returns null when the charset is empty or output dimensions are non-positive.
 * @param pixels Flat RGBA buffer from ImageData.data (4 consecutive [R, G, B, A] bytes per pixel).
 * @param columns Width of the pixel grid and resulting ASCII output in characters.
 * @param lineCount Height of the pixel grid and resulting ASCII output in lines.
 * @param settings Active conversion options (charset, brightness, contrast, invert, colorMode).
 * @returns AsciiResult with newline-joined text, 2D cell rows, and grid size, or null on invalid inputs.
 */
export function convertPixelDataToAscii(pixels: Uint8ClampedArray, columns: number, lineCount: number, settings: AsciiSettings): AsciiResult | null {
  // Split by Unicode code points so multi-byte glyphs stay intact.
  const chars = Array.from(settings.charset);
  if (chars.length <= 0 || columns <= 0 || lineCount <= 0) return null;

  const rows: AsciiCell[][] = new Array(lineCount);
  const lines: string[] = new Array(lineCount);
  const lastCharIndex = chars.length - 1;

  // Precompute per-frame adjustments once outside the pixel loop.
  const brightnessOffset = (settings.brightness / 100) * 255;
  const contrastFactor = getContrastFactor(settings.contrast);
  const useOriginalColor = settings.colorMode === "original";

  for (let y = 0; y < lineCount; y++) {
    const row: AsciiCell[] = new Array(columns);
    let line = "";

    for (let x = 0; x < columns; x++) {
      // Each pixel occupies 4 consecutive bytes [R, G, B, A] in the flat buffer.
      const offset = (y * columns + x) * 4;
      const alpha = pixels[offset + 3];

      // Keep transparent pixels blank regardless of the invert setting.
      if (alpha < ALPHA_TRANSPARENT_THRESHOLD) {
        row[x] = { char: " " }
        line += " ";
        continue;
      }

      // Get the [R, G, B] values from pixels data.
      const r = adjustChannel(pixels[offset], brightnessOffset, contrastFactor);
      const g = adjustChannel(pixels[offset + 1], brightnessOffset, contrastFactor);
      const b = adjustChannel(pixels[offset + 2], brightnessOffset, contrastFactor);

      // Compute Rec. 709 perceived luminance and blend semi-transparent edges over the backdrop.
      const alphaRatio = alpha / 255;
      const rawLuminance = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const backdropLuminance = settings.invert ? 0 : 255;
      const blendedLuminance = alphaRatio * rawLuminance + backdropLuminance * (1 - alphaRatio);
      const mappedLuminance = settings.invert ? 255 - blendedLuminance : blendedLuminance;

      // Guard single-character charsets and map [0, 255] luminance to the charset index range.
      const charsetIndex = lastCharIndex === 0 ? 0 : Math.round((mappedLuminance / 255) * lastCharIndex);
      const char = chars[charsetIndex];

      // Omit color metadata on blank spaces and in monochrome mode to keep cell objects lean.
      if (useOriginalColor && char !== " ") {
        row[x] = { char, color: `rgb(${r}, ${g}, ${b})` }
      } else row[x] = { char }

      line += char;
    }

    rows[y] = row;
    lines[y] = line;
  }

  return {
    text: lines.join("\n"),
    rows,
    columns,
    lineCount

  };
}

/**
 * Merges consecutive cells that share the same color into single text runs (run-length grouping).
 * Cuts down SVG <tspan> nodes and canvas fillText calls when rendering colored output.
 * @param row Single ordered row of AsciiCell items from AsciiResult.rows.
 * @returns Ordered list of AsciiRun segments where adjacent identical colors are concatenated (empty if row is empty).
 */
export function groupRowRuns(row: AsciiCell[]): AsciiRun[] {
  if (row.length === 0) return [];

  const runs: AsciiRun[] = [];
  let currentText = row[0].char;
  let currentColor = row[0].color;

  const packedRun = (text: string, color: string | undefined): AsciiRun => {
    return color !== undefined ? { text: text, color: color } : { text: text }
  }

  // Start at index 1 because row[0] initializes the first run.
  for (let i = 1; i < row.length; i++) {
    const cell = row[i];
    if (cell.color === currentColor) {
      currentText += cell.char;
    } else {
      runs.push(packedRun(currentText, currentColor));
      currentText = cell.char;
      currentColor = cell.color;
    }
  }

  runs.push(packedRun(currentText, currentColor));
  return runs;
}

/**
 * Downscales a decoded SourceImage on an offscreen canvas to sample its RGBA pixels for ASCII conversion.
 * Returns null if the charset is empty, canvas 2D context is unavailable, or pixel reading fails.
 * @param image Decoded source image carrying natural dimensions and its loaded HTMLImageElement.
 * @param settings Active conversion options (columns, charset, brightness, contrast, invert, colorMode).
 * @returns Converted AsciiResult ready for preview or export, or null when conversion cannot complete.
 */
export default function convertImageToAscii(image: SourceImage, settings: AsciiSettings): AsciiResult | null {
  if (settings.charset.length === 0) return null;

  const { columns, rows } = calculateAsciiDimensions(image.width, image.height, settings.columns);

  // Sampling directly at (columns x rows) lets the browser hardware-average pixel blocks.
  const canvas = document.createElement("canvas");
  canvas.width = columns;
  canvas.height = rows;

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;

  ctx.clearRect(0, 0, columns, rows);
  ctx.drawImage(image.element, 0, 0, columns, rows);

  // Guard against tainted-canvas SecurityError or failed pixel reads.
  try {
    const { data } = ctx.getImageData(0, 0, columns, rows);
    return convertPixelDataToAscii(data, columns, rows, settings);
  } catch { return null; }
}