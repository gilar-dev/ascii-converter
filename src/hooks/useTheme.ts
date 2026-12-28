import { useEffect, useState } from "react";
import type { Theme } from "../types/ascii";

const THEME_STORAGE_KEY = "ascii-converter-theme";

function readStoredTheme(): Theme | null {
  // Get stored theme from local storage, check if it's valid
  const stored = localStorage.getItem(THEME_STORAGE_KEY);
  return (stored === "light" || stored === "dark") ? stored : null;
}

function getInitialTheme(): Theme {
  const stored = readStoredTheme();
  if (stored) return stored;
  // Read user OS theme preference (dark or light mode)
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

export default function useTheme() {
  const [theme, setTheme] = useState<Theme>(getInitialTheme);

  useEffect(() => {
    // Apply theme claass to HTML document element
    document.documentElement.classList.toggle("dark", theme === "dark");
  }, [theme]);

  useEffect(() => {
    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleSystemChange = (event: MediaQueryListEvent) => {
      // Respect OS theme changes only when the user has not saved an explicit override.
      if (readStoredTheme() !== null) return;
      setTheme(event.matches ? "dark" : "light");
    };

    mediaQuery.addEventListener("change", handleSystemChange);
    // Cleanup the event listener on unmount
    return () => {
      mediaQuery.removeEventListener("change", handleSystemChange);
    }
  }, []);

  const toggleTheme = () => {
    setTheme((current) => {
      const next: Theme = current === "dark" ? "light" : "dark";
      // Update the stored theme in local storage
      localStorage.setItem(THEME_STORAGE_KEY, next);
      return next;
    });
  };

  return { theme, toggleTheme };
}