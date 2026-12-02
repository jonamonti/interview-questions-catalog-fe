import { useSyncExternalStore } from "react";
import {
  applyTheme,
  chooseTheme,
  getAppliedTheme,
  getSystemTheme,
  readSavedTheme,
  type Theme,
} from "./theme";

const subscribe = (onChange: () => void) => {
  // Re-render when the attribute changes, whoever changed it
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });

  // With nothing saved, the theme keeps following the system setting
  const media = window.matchMedia("(prefers-color-scheme: light)");
  const onSystemChange = () => {
    if (readSavedTheme() === null) applyTheme(getSystemTheme());
  };
  media.addEventListener("change", onSystemChange);

  return () => {
    observer.disconnect();
    media.removeEventListener("change", onSystemChange);
  };
};

const useTheme = (): { theme: Theme; setTheme: (theme: Theme) => void } => {
  const theme = useSyncExternalStore<Theme>(
    subscribe,
    getAppliedTheme,
    () => "dark",
  );
  return { theme, setTheme: chooseTheme };
};

export default useTheme;
