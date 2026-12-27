export type Theme = "light" | "dark";
export type ColorMode = "original" | "monochrome";
export type CharsetPresetKey = "standard" | "simple" | "binary" | "blocks" | "detailed";
export type AsciiSettingKeys = keyof AsciiSettings;

export interface SourceImage {
  url: string;
  name: string;
  width: number;
  height: number;
  size: number;
  type: string;
  element: HTMLImageElement;
}

export interface AsciiSettings {
  columns: number;
  charset: string;
  brightness: number;
  contrast: number;
  invert: boolean;
  colorMode: ColorMode;
}

export interface AsciiDimensions {
  columns: number;
  rows: number;
}

export interface AsciiCell {
  char: string;
  color?: string;
}

export interface AsciiRun {
  text: string;
  color?: string;
}

export interface AsciiResult {
  text: string;
  rows: AsciiCell[][];
  columns: number;
  lineCount: number;
}
