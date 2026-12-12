export type Theme = "dark" | "light";

// Must stay in sync with src/theme/theme-init.js, a plain script that the build writes into index.html
// loads in the head: it sets the theme before React loads, so the page never
// flashes the wrong one. (It is a file and not inline code so the Content
// Security Policy can forbid inline scripts.)
export const THEME_STORAGE_KEY = "theme";

const isTheme = (value: unknown): value is Theme =>
  value === "dark" || value === "light";

// localStorage can throw (private windows, blocked site data), so every access
// is wrapped and the app works without it.
export const readSavedTheme = (): Theme | null => {
  try {
    const value = localStorage.getItem(THEME_STORAGE_KEY);
    return isTheme(value) ? value : null;
  } catch {
    return null;
  }
};

export const getSystemTheme = (): Theme =>
  window.matchMedia("(prefers-color-scheme: light)").matches ? "light" : "dark";

// The page's theme is the data-theme attribute on <html>: the CSS reads it, and
// so does the React hook, so there is a single source of truth.
export const getAppliedTheme = (): Theme => {
  const value = document.documentElement.dataset.theme;
  return isTheme(value) ? value : "dark";
};

export const applyTheme = (theme: Theme) => {
  document.documentElement.dataset.theme = theme;
};

// A visitor's choice is applied and saved; it wins over the system setting
// from then on.
export const chooseTheme = (theme: Theme) => {
  applyTheme(theme);
  try {
    localStorage.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // Not saved: the choice still holds for this visit
  }
};
