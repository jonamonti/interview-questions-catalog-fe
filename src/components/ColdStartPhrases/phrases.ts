// What to say while the free server wakes up (set B, chosen on 2026-12-04).
// The phrases follow time, not the server's real state, so none of them claims
// that the server is up.
export const PANEL_PHRASES = [
  "Waking up the server…",
  "It naps when nobody's around. Free tier life.",
  "Meanwhile, play with the cubes.",
  "Still stretching. Almost awake.",
  "Fetching the questions…",
  "Almost there!",
] as const;

// On a phone the cubes are not shown, so that phrase is skipped
export const PHONE_PHRASES = PANEL_PHRASES.filter(
  (phrase) => !phrase.includes("cubes"),
);
