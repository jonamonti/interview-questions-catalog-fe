import { grantAnalytics, revokeAnalytics } from "./analytics";

// The visitor's answer about analytics, kept in this browser only
// (localStorage). `null` means not asked yet.
export type Choice = "granted" | "denied" | null;

const KEY = "analytics-consent";

const read = (): Choice => {
  try {
    const value = window.localStorage.getItem(KEY);
    return value === "granted" || value === "denied" ? value : null;
  } catch {
    // Blocked storage: ask again next time
    return null;
  }
};

let current: Choice = read();
const listeners = new Set<() => void>();

// For useSyncExternalStore, so the banner and the privacy page agree
export const getChoice = () => current;
export const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
};

export const setChoice = (choice: "granted" | "denied") => {
  current = choice;
  try {
    window.localStorage.setItem(KEY, choice);
  } catch {
    // The answer still holds for this visit
  }
  if (choice === "granted") grantAnalytics();
  else revokeAnalytics();
  listeners.forEach((listener) => listener());
};

// On start: a visitor who accepted earlier is measured from the first page
export const applyStoredChoice = () => {
  if (current === "granted") grantAnalytics();
};
