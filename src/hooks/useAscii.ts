import { useDeferredValue, useMemo, useState } from "react";
import type { AsciiResult, AsciiSettings, AsciiSettingKeys, CharsetPresetKey } from "../types/ascii";
import useImageSource from "./useImageSource";
import convertImageToAscii from "../libs/asciiConverter";

export const ACCEPTED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/x-icon",
  "image/webp"
] as const;

export const ASCCI_SLIDER_LIMITS = {
  columns: { min: 20, max: 200, step: 1 },
  brightness: { min: -100, max: 100, step: 5 },
  contrast: { min: -100, max: 100, step: 5 }
} as const;

export const CHARSET_PRESETS: Record<CharsetPresetKey, { label: string, chars: string }> = {
  standard: { label: "Standard", chars: "@%#*+=-:. " },
  simple: { label: "Simple", chars: "@#*. " },
  binary: { label: "Binary", chars: "10 " },
  blocks: { label: "Blocks", chars: "█▓▒░ " },
  detailed: { label: "Detailed", chars: "$@B%8&WM#*oahkbdpqwmZO0QLCJUYXzcvunxrjft/\\|()1{}[]?-_+~<>i!lI;:,\"^`. " },
}

const DEFAULT_ASCII_SETTINGS: AsciiSettings = {
  charset: CHARSET_PRESETS.standard.chars,
  columns: 80,
  brightness: 0,
  contrast: 0,
  invert: false,
  colorMode: "monochrome"
}

export default function useAscii() {
  const { image, isLoading, error, selectImage, clearImage } = useImageSource();
  const [settings, setSettings] = useState<AsciiSettings>(DEFAULT_ASCII_SETTINGS);
  const deferredSettings = useDeferredValue(settings);

  const updateSetting = (key: AsciiSettingKeys, value: AsciiSettings[AsciiSettingKeys]) => {
    setSettings((current) => ({ ...current, [key]: value }));
  };

  const hasCustomSettings = (
    Object.keys(DEFAULT_ASCII_SETTINGS) as (keyof AsciiSettings)[]
  ).some((key) => settings[key] !== DEFAULT_ASCII_SETTINGS[key]);

  const result: AsciiResult | null = useMemo(() => (
    image ? convertImageToAscii(image, deferredSettings) : null
  ), [image, deferredSettings]);

  const resetSettings = () => {
    setSettings(DEFAULT_ASCII_SETTINGS);
  };

  return {
    image,
    isLoading,
    error,
    settings,
    result,
    hasCustomSettings,
    selectImage,
    clearImage,
    updateSetting,
    resetSettings,
  };
}
