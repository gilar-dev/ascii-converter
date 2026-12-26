import { describe, expect, it } from "vitest";
import type { AsciiSettings } from "../types/ascii";
import {
  CHAR_ASPECT_RATIO,
  calculateAsciiDimensions,
  convertPixelDataToAscii,
  groupRowRuns,
} from "./asciiConverter";

const BASE_SETTINGS: AsciiSettings = {
  columns: 2,
  charset: "@#. ",
  brightness: 0,
  contrast: 0,
  invert: false,
  colorMode: "monochrome",
};

describe("asciiConverter", () => {
  it("compensates output rows for monospace character aspect ratio", () => {
    const square = calculateAsciiDimensions(400, 400, 80);
    expect(square).toEqual({
      columns: 80,
      rows: Math.round(80 * CHAR_ASPECT_RATIO),
    });

    const wide = calculateAsciiDimensions(1600, 400, 80);
    expect(wide).toEqual({
      columns: 80,
      rows: Math.round((400 / 1600) * 80 * CHAR_ASPECT_RATIO),
    });

    const tiny = calculateAsciiDimensions(1000, 1, 20);
    expect(tiny.rows).toBe(1);
  });

  it("maps dark pixels to dense characters and light pixels to light characters", () => {
    // 2x2: black, dark gray, light gray, white
    const pixels = new Uint8ClampedArray([
      0, 0, 0, 255,
      85, 85, 85, 255,
      170, 170, 170, 255,
      255, 255, 255, 255,
    ]);

    const result = convertPixelDataToAscii(pixels, 2, 2, BASE_SETTINGS);
    expect(result).not.toBeNull();
    expect(result?.text).toBe("@#\n. ");
    expect(result?.columns).toBe(2);
    expect(result?.lineCount).toBe(2);
  });

  it("reverses luminance mapping when invert is enabled", () => {
    const pixels = new Uint8ClampedArray([
      0, 0, 0, 255,
      255, 255, 255, 255,
    ]);

    const inverted = convertPixelDataToAscii(pixels, 2, 1, {
      ...BASE_SETTINGS,
      invert: true,
    });
    expect(inverted?.text).toBe(" @");
  });

  it("keeps fully transparent pixels blank regardless of invert", () => {
    const pixels = new Uint8ClampedArray([
      0, 0, 0, 0,
      0, 0, 0, 255,
    ]);

    const normal = convertPixelDataToAscii(pixels, 2, 1, BASE_SETTINGS);
    const inverted = convertPixelDataToAscii(pixels, 2, 1, {
      ...BASE_SETTINGS,
      invert: true,
    });

    expect(normal?.text).toBe(" @");
    expect(inverted?.text).toBe("  ");
  });

  it("applies brightness and contrast adjustments", () => {
    const midGray = new Uint8ClampedArray([128, 128, 128, 255]);

    const darker = convertPixelDataToAscii(midGray, 1, 1, {
      ...BASE_SETTINGS,
      brightness: -60,
    });
    const brighter = convertPixelDataToAscii(midGray, 1, 1, {
      ...BASE_SETTINGS,
      brightness: 60,
    });

    expect(darker?.text).toBe("@");
    expect(brighter?.text).toBe(" ");

    const nearMid = new Uint8ClampedArray([
      110, 110, 110, 255,
      146, 146, 146, 255,
    ]);
    const highContrast = convertPixelDataToAscii(nearMid, 2, 1, {
      ...BASE_SETTINGS,
      contrast: 100,
    });
    expect(highContrast?.text).toBe("@ ");
  });

  it("attaches RGB colors only in original color mode and omits colors on spaces", () => {
    const pixels = new Uint8ClampedArray([
      20, 120, 220, 255,
      255, 255, 255, 255,
    ]);

    const colored = convertPixelDataToAscii(pixels, 2, 1, {
      ...BASE_SETTINGS,
      colorMode: "original",
    });

    expect(colored?.rows[0][0].color).toBe("rgb(20, 120, 220)");
    expect(colored?.rows[0][1].char).toBe(" ");
    expect(colored?.rows[0][1].color).toBeUndefined();
  });

  it("handles empty and single-character charsets safely", () => {
    const pixels = new Uint8ClampedArray([0, 0, 0, 255, 255, 255, 255, 255]);

    expect(
      convertPixelDataToAscii(pixels, 2, 1, { ...BASE_SETTINGS, charset: "" })
    ).toBeNull();

    const single = convertPixelDataToAscii(pixels, 2, 1, {
      ...BASE_SETTINGS,
      charset: "#",
    });
    expect(single?.text).toBe("##");
  });

  it("groups adjacent cells with identical color into runs", () => {
    const runs = groupRowRuns([
      { char: "@", color: "rgb(10, 20, 30)" },
      { char: "#", color: "rgb(10, 20, 30)" },
      { char: " " },
      { char: " " },
      { char: ".", color: "rgb(40, 50, 60)" },
    ]);

    expect(runs).toEqual([
      { text: "@#", color: "rgb(10, 20, 30)" },
      { text: "  " },
      { text: ".", color: "rgb(40, 50, 60)" },
    ]);
  });
});
