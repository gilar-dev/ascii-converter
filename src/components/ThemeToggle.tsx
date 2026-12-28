import type { Theme } from "../types/ascii";

interface ThemeToggleProps {
  theme: Theme;
  onToggle: () => void;
}

/**
 * Toggle button that switches between light and dark themes while displaying the active theme icon and label.
 * @param theme Current active theme ("light" or "dark") used to render the matching icon, label, and aria-pressed state.
 * @param onToggle Callback invoked on click to switch and persist the opposite theme.
 */
export default function ThemeToggle({ theme, onToggle }: ThemeToggleProps) {
  return (
    <button
      type="button"
      aria-label={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={theme === "dark"}
      className="inline-flex min-h-11 items-center gap-2 rounded-md border border-default bg-surface px-3 py-2 text-sm font-medium text-primary transition-colors hover:bg-muted active:opacity-85"
      onClick={onToggle}
    >
      {theme === "light" ? (
        // Light icon (sun)
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <circle cx="12" cy="12" r="4" />
          <path d="M12 2v2" />
          <path d="M12 20v2" />
          <path d="m4.93 4.93 1.41 1.41" />
          <path d="m17.66 17.66 1.41 1.41" />
          <path d="M2 12h2" />
          <path d="M20 12h2" />
          <path d="m6.34 17.66-1.41 1.41" />
          <path d="m19.07 4.93-1.41 1.41" />
        </svg>
      ) : (
        // Dark icon (moon)
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z" />
        </svg>
      )}
      <span>{theme === "light" ? "Light" : "Dark"}</span>
    </button>
  );
}