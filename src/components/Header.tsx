import ThemeToggle from "./ThemeToggle";
import type { Theme } from "../types/ascii";

interface HeaderProps {
  theme: Theme;
  onToggleTheme: () => void;
}

/**
 * Sticky top application bar displaying the product title, desktop tagline, and theme toggle control.
 * @param theme Active application theme ("light" or "dark") forwarded to ThemeToggle.
 * @param onToggleTheme Callback invoked by ThemeToggle to switch and persist the theme.
 */
export default function Header({ theme, onToggleTheme }: HeaderProps) {
  return (
    <header className="sticky top-0 z-50 border-b border-default bg-canvas">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 lg:px-8">
        <div className="flex items-baseline gap-3">
          <h1 className="text-xl font-bold tracking-[-0.02em] text-primary">
            ASCII Converter
          </h1>
          <span className="hidden text-sm text-secondary sm:inline">
            Image to character art workspace
          </span>
        </div>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
    </header>
  );
}