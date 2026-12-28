import { useState, useId } from "react";
import { ASCCI_SLIDER_LIMITS, CHARSET_PRESETS } from "../hooks/useAscii";
import type { AsciiSettings, CharsetPresetKey, ColorMode } from "../types/ascii";

type CharsetKeyOption = CharsetPresetKey | "custom";

interface AsciiControllerProps {
  settings: AsciiSettings;
  hasCustomSettings: boolean;
  onSettingChange: <K extends keyof AsciiSettings>(key: K, value: AsciiSettings[K]) => void;
  onReset: () => void;
}

interface CharsetControllerProps {
  charset: string;
  isCustom: boolean;
  selectedValue: CharsetKeyOption;
  onCharsetChange: (value: CharsetKeyOption) => void;
  onPresetChange: (value: string) => void;
}

interface RangeControllerProps {
  label: string;
  value: number;
  valueText: string;
  min: number;
  max: number;
  step: number;
  onChange: (value: number) => void;
}

interface ColorModeControllerProps {
  colorMode: ColorMode;
  onChange: (value: ColorMode) => void;
}

interface InvertBrightnessControllerProps {
  isInverted: boolean;
  onChange: (value: boolean) => void;
}

const PRESET_ENTRIES = Object.entries(CHARSET_PRESETS) as [
  CharsetPresetKey,
  { label: string; chars: string }
][];

const COLOR_MODES: { value: ColorMode; label: string }[] = [
  { value: "monochrome", label: "Monochrome" },
  { value: "original", label: "Original" },
];

/**
 * Renders the character set preset selector alongside the editable or read-only charset preview input.
 * @param charset Active character sequence displayed in the text input.
 * @param isCustom Unlocks the text input for manual editing when custom mode is active.
 * @param selectedValue Currently selected preset key or "custom" bound to the dropdown.
 * @param onChange Callback fired with the updated string whenever the custom charset input changes.
 * @param onHandleChange Callback fired when the user picks a preset key or switches to "custom".
 */
function CharsetController({
  charset,
  isCustom,
  selectedValue,
  onPresetChange,
  onCharsetChange
}: CharsetControllerProps) {
  const charsetId = useId();

  return (
    <div className="space-y-2">
      <label htmlFor={charsetId} className="block text-sm font-medium text-primary">
        Character set
      </label>
      <select
        id={charsetId}
        value={selectedValue}
        onChange={(event) => onCharsetChange(event.target.value as CharsetKeyOption)}
        className="control-select"
      >
        {PRESET_ENTRIES.map(([key, preset]) => (
          <option key={key} value={key}>{preset.label}</option>
        ))}
        <option value="custom">Custom</option>
      </select>
      <input
        type="text"
        aria-label="Active character set"
        value={charset}
        readOnly={!isCustom}
        disabled={!isCustom}
        onChange={(event) => onPresetChange(event.target.value)}
        className={`control-charset-preview ${isCustom ? "bg-muted" : "outline-none bg-muted/50"}`}
      />
    </div>
  );
}

/**
 * Renders a labeled range slider with a live monospace value readout and a unique label-input association.
 * @param label Visible setting name linked to the range input via htmlFor.
 * @param value Current numeric value bound to the slider.
 * @param valueText Formatted readout displayed beside the label (for example "80 chars").
 * @param min Minimum allowed numeric value for the slider.
 * @param max Maximum allowed numeric value for the slider.
 * @param step Increment between adjacent slider positions.
 * @param onChange Callback fired with the parsed numeric value whenever the slider moves.
 */
function RangeController({
  label,
  value,
  valueText,
  min,
  max,
  step,
  onChange
}: RangeControllerProps) {
  const inputId = useId();

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between text-sm">
        <label htmlFor={inputId} className="font-medium text-primary">{label}</label>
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

/**
 * Renders the monochrome vs. original color mode toggle buttons as an accessible fieldset.
 * @param colorMode Active output mode used to mark the pressed toggle button via aria-pressed.
 * @param onChange Callback invoked with the selected ColorMode when a mode button is clicked.
 */
function ColorModeController({ colorMode, onChange }: ColorModeControllerProps) {
  return (
    <fieldset className="space-y-2">
      <legend className="block text-sm font-medium text-primary">Color mode</legend>
      <div className="grid grid-cols-2 gap-2">
        {COLOR_MODES.map((mode) => (
          <button
            key={mode.value}
            type="button"
            aria-pressed={colorMode === mode.value}
            onClick={() => onChange(mode.value)}
            className="control-mode-btn"
          >
            {mode.label}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

/**
 * Renders the full-row checkbox toggle that flips dark-to-light character mapping.
 * @param isInverted Controlled checked state indicating whether luminance mapping is inverted.
 * @param onChange Callback invoked with the updated boolean state when the checkbox toggles.
 */
function InvertBrightnessController({ isInverted, onChange }: InvertBrightnessControllerProps) {
  const invertId = useId();

  return (
    <label htmlFor={invertId} className="control-toggle-row">
      <span>Invert brightness</span>
      <input
        id={invertId}
        type="checkbox"
        checked={isInverted}
        onChange={(event) => onChange(event.target.checked)}
        className="h-4 w-4 accent-primary"
      />
    </label>
  );
}

/**
 * Sidebar panel for tuning ASCII conversion settings
 * (charset, width, brightness, contrast, color mode, and invert).
 * @param settings Current conversion settings from useAscii.
 * @param hasCustomSettings Enables the reset button only when settings differ from defaults.
 * @param onSettingChange Updates a single AsciiSettings field by key.
 * @param onReset Restores all conversion settings to their default values.
 */
export default function AsciiController({
  settings,
  hasCustomSettings,
  onSettingChange,
  onReset
}: AsciiControllerProps) {
  const [isCustom, setIsCustom] = useState(false);
  const matchedPreset = PRESET_ENTRIES.find(([, preset]) => preset.chars === settings.charset);
  const selectedValue = isCustom || !matchedPreset ? "custom" : matchedPreset[0];

  const handleCharsetChange = (value: CharsetKeyOption) => {
    // Keep the current charset string as a starting point when entering custom mode.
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

      <CharsetController
        charset={settings.charset}
        isCustom={isCustom}
        selectedValue={selectedValue}
        onCharsetChange={handleCharsetChange}
        onPresetChange={(value) => onSettingChange("charset", value)}
      />

      <RangeController
        label="Width (columns)"
        value={settings.columns}
        valueText={`${settings.columns} chars`}
        min={ASCCI_SLIDER_LIMITS.columns.min}
        max={ASCCI_SLIDER_LIMITS.columns.max}
        step={ASCCI_SLIDER_LIMITS.columns.step}
        onChange={(value) => onSettingChange("columns", value)}
      />

      <RangeController
        label="Brightness"
        value={settings.brightness}
        valueText={String(settings.brightness)}
        min={ASCCI_SLIDER_LIMITS.brightness.min}
        max={ASCCI_SLIDER_LIMITS.brightness.max}
        step={ASCCI_SLIDER_LIMITS.brightness.step}
        onChange={(value) => onSettingChange("brightness", value)}
      />

      <RangeController
        label="Contrast"
        value={settings.contrast}
        valueText={String(settings.contrast)}
        min={ASCCI_SLIDER_LIMITS.contrast.min}
        max={ASCCI_SLIDER_LIMITS.contrast.max}
        step={ASCCI_SLIDER_LIMITS.contrast.step}
        onChange={(value) => onSettingChange("contrast", value)}
      />

      <ColorModeController
        colorMode={settings.colorMode}
        onChange={(value) => onSettingChange("colorMode", value)}
      />


      <InvertBrightnessController
        isInverted={settings.invert}
        onChange={(value) => onSettingChange("invert", value)}
      />
    </section >
  );
}