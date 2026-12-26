import AsciiController from "./components/AsciiController";
import AsciiExporter from "./components/AsciiExporter";
import AsciiPreview from "./components/AsciiPreview";
import Header from "./components/Header";
import ImageUploader from "./components/ImageUploader";
import useAscii from "./hooks/useAscii";
import useTheme from "./hooks/useTheme";

export default function App() {
  const { theme, toggleTheme } = useTheme();
  const {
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
  } = useAscii();

  return (
    <div className="flex min-h-screen flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Header theme={theme} onToggleTheme={toggleTheme} />

      <div className="mx-auto flex w-full max-w-[1280px] flex-1 flex-col gap-6 px-4 py-6 lg:flex-row lg:px-8">
        <aside
          aria-label="Image and conversion controls"
          className="flex w-full shrink-0 flex-col gap-6 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--bg-surface)] p-4 lg:w-80 lg:p-6"
        >
          <ImageUploader
            image={image}
            isLoading={isLoading}
            error={error}
            onImageSelect={selectImage}
            onImageClear={clearImage}
          />
          <hr className="border-[var(--border-default)]" />
          <AsciiController
            settings={settings}
            hasCustomSettings={hasCustomSettings}
            onSettingChange={updateSetting}
            onReset={resetSettings}
          />
        </aside>

        <main className="flex min-w-0 flex-1 flex-col gap-4">
          <AsciiPreview
            image={image}
            settings={settings}
            result={result}
            isLoading={isLoading}
            error={error}
          />
          <AsciiExporter
            result={result}
            sourceName={image?.name}
            colorMode={settings.colorMode}
          />
        </main>
      </div>
    </div>
  );
}
