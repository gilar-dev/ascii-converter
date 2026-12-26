import ThemeToggle from "./ThemeToggle";
import type { Theme } from "../types/ascii";

interface HeaderProps {
  theme: Theme;
  onToggleTheme: () => void;
}

export default function Header({ theme, onToggleTheme }: HeaderProps) {
  return (
    <header className="border-b border-[var(--border-default)] bg-[var(--bg-canvas)] sticky top-0 z-50">
      <div className="mx-auto flex max-w-[1280px] items-center justify-between gap-4 px-4 py-3 lg:px-8">
        <div className="flex items-baseline gap-3">
          <h1 className="text-xl font-bold tracking-[-0.02em] text-[var(--text-primary)]">
            ASCII Converter
          </h1>
          <span className="hidden text-sm text-[var(--text-secondary)] sm:inline">
            Image to character art workspace
          </span>
        </div>
        <ThemeToggle theme={theme} onToggle={onToggleTheme} />
      </div>
    </header>
  );
}