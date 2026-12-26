import { useState, useId } from "react";
import { ASCCI_SLIDER_LIMITS, CHARSET_PRESETS } from "../hooks/useAscii";
import type { AsciiSettings, CharsetPresetKey, ColorMode } from "../types/ascii";

interface AsciiControllerProps {
  settings: AsciiSettings;
  hasCustomSettings: boolean;
  onSettingChange: <K extends keyof AsciiSettings>(key: K, value: AsciiSettings[K]) => void;
  onReset: () => void;
}

interface RangeControlProps {
  label: string;
  value: number;
  valueText: string;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}

const PRESET_ENTRIES = Object.entries(CHARSET_PRESETS) as [
  CharsetPresetKey,
  { label: string; chars: string }
][];

const COLOR_MODES: { value: ColorMode; label: string }[] = [
  { value: "monochrome", label: "Monochrome" },
  { value: "original", label: "Original" },
];

function RangeControl({
  label,
  value,
  valueText,
  min,
  max,
  step,
  onChange,
}: RangeControlProps) {
  const inputId = useId();

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <label htmlFor={inputId} className="font-medium text-primary">
          {label}
        </label>
        <span className="font-mono text-xs text-secondary">{valueText}</span>
      </div>
      <input
        id={inputId}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="min-h-11 w-full accent-primary"
      />
    </div>
  );
}

export default function AsciiController({
  settings,
  hasCustomSettings,
  onSettingChange,
  onReset,
}: AsciiControllerProps) {
  const charsetId = useId();
  const invertId = useId();
  const [isCustom, setIsCustom] = useState(false);

  const matchedPreset = PRESET_ENTRIES.find(([, preset]) => preset.chars === settings.charset);
  const selectedValue = isCustom || !matchedPreset ? "custom" : matchedPreset[0];

  const handleCharsetChange = (value: CharsetPresetKey | "custom") => {
    if (value === "custom") {
      setIsCustom(true);
      return;
    }
    setIsCustom(false);
    onSettingChange("charset", CHARSET_PRESETS[value].chars);
  }

  const handleReset = () => {
    setIsCustom(false);
    onReset();
  };

  return (
    <section aria-labelledby="settings-heading" className="space-y-5">
      {/* Heading and reset button for setting options */}
      <div className="flex items-center justify-between">
        <h2 id="settings-heading" className="text-sm font-semibold text-primary">
          Conversion Settings
        </h2>
        <button
          type="button"
          onClick={handleReset}
          disabled={!hasCustomSettings}
          className="control-reset-btn"
        >
          Reset defaults
        </button>
      </div>

      {/* Charset selection controls */}
      <div className="space-y-2">
        <label htmlFor={charsetId} className="block text-sm font-medium text-primary">
          Character set
        </label>
        <select
          id={charsetId}
          value={selectedValue}
          onChange={(event) => handleCharsetChange(event.target.value as CharsetPresetKey | "custom")}
          className="control-select"
        >
          {PRESET_ENTRIES.map(([key, preset]) => (
            <option key={key} value={key}>
              {preset.label}
            </option>
          ))}
          <option value={"custom"}>
            Custom
          </option>
        </select>
        <input
          type="text"
          aria-label="Active character set"
          value={settings.charset}
          readOnly={!isCustom}
          disabled={!isCustom}
          onChange={(event) => onSettingChange("charset", event.target.value)}
          className={`control-charset-preview ${isCustom ? "bg-muted!" : "outline-none"}`}
        />
      </div>

      {/* Width (columns) adjustment control */}
      <RangeControl
        label="Width (columns)"
        value={settings.columns}
        valueText={`${settings.columns} chars`}
        min={ASCCI_SLIDER_LIMITS.columns.min}
        max={ASCCI_SLIDER_LIMITS.columns.max}
        step={ASCCI_SLIDER_LIMITS.columns.step}
        onChange={(value) => onSettingChange("columns", value)}
      />

      {/* Brightness adjustment control */}
      <RangeControl
        label="Brightness"
        value={settings.brightness}
        valueText={String(settings.brightness)}
        min={ASCCI_SLIDER_LIMITS.brightness.min}
        max={ASCCI_SLIDER_LIMITS.brightness.max}
        step={ASCCI_SLIDER_LIMITS.brightness.step}
        onChange={(value) => onSettingChange("brightness", value)}
      />

      {/* Contrast adjustment control */}
      <RangeControl
        label="Contrast"
        value={settings.contrast}
        valueText={String(settings.contrast)}
        min={ASCCI_SLIDER_LIMITS.contrast.min}
        max={ASCCI_SLIDER_LIMITS.contrast.max}
        step={ASCCI_SLIDER_LIMITS.contrast.step}
        onChange={(value) => onSettingChange("contrast", value)}
      />

      {/* Control mode section control */}
      <fieldset className="space-y-2">
        <legend className="block text-sm font-medium text-primary">
          Color mode
        </legend>
        <div className="grid grid-cols-2 gap-2">
          {COLOR_MODES.map((mode) => (
            <button
              key={mode.value}
              type="button"
              aria-pressed={settings.colorMode === mode.value}
              onClick={() => onSettingChange("colorMode", mode.value)}
              className="control-mode-btn"
            >
              {mode.label}
            </button>
          ))}
        </div>
      </fieldset>

      {/* Invert brightness toggle control */}
      <label htmlFor={invertId} className="control-toggle-row">
        <span>Invert brightness</span>
        <input
          id={invertId}
          type="checkbox"
          checked={settings.invert}
          onChange={(event) => onSettingChange("invert", event.target.checked)}
          className="h-4 w-4 accent-primary"
        />
      </label>
    </section >
  );
}