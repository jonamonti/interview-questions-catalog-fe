import { useEffect, useState } from "react";
import styles from "./ColdStartPhrases.module.css";

// A new phrase every 10 seconds, counted from when the previous one started
export const PHRASE_MS = 10_000;
// Typing speed: 40 to 60 ms per character, so it feels human
const TYPE_MIN_MS = 40;
const TYPE_MAX_MS = 60;
// The same time as the fade between questions (FADE_OUT_MS in HomePage)
export const FADE_MS = 400;

type Props = {
  phrases: readonly string[];
  // The data arrived: fade the phrase out, then call `onGone`
  done?: boolean;
  onGone?: () => void;
};

// Types the phrases one after the other. The last one stays until `done`.
// Nothing is left running: every timer is cleared when the phrase changes, the
// data arrives or the component goes away.
const ColdStartPhrases = ({ phrases, done = false, onGone }: Props) => {
  const [index, setIndex] = useState(0);
  const [typed, setTyped] = useState(0);
  const [isFadingOut, setIsFadingOut] = useState(false);
  // Read once: whoever turns the setting on while this shows gets it next time
  const [reduceMotion] = useState(
    () => window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );

  const phrase = phrases[index];
  const isLast = index === phrases.length - 1;

  // Typing: one character at a time, with a little random jitter
  useEffect(() => {
    if (reduceMotion || done) return;
    let count = 0;
    let timer: ReturnType<typeof setTimeout>;
    const typeNext = () => {
      count += 1;
      setTyped(count);
      if (count < phrase.length) {
        timer = setTimeout(
          typeNext,
          TYPE_MIN_MS + Math.random() * (TYPE_MAX_MS - TYPE_MIN_MS),
        );
      }
    };
    timer = setTimeout(typeNext, TYPE_MIN_MS);
    return () => clearTimeout(timer);
  }, [phrase, reduceMotion, done]);

  // The next phrase: fade out just before the 10 seconds are up, then swap
  useEffect(() => {
    if (isLast || done) return;
    const fade = setTimeout(() => setIsFadingOut(true), PHRASE_MS - FADE_MS);
    const next = setTimeout(() => {
      setIndex((current) => current + 1);
      setTyped(0);
      setIsFadingOut(false);
    }, PHRASE_MS);
    return () => {
      clearTimeout(fade);
      clearTimeout(next);
    };
  }, [index, isLast, done]);

  // The data arrived: the current phrase fades out, then the parent moves on
  useEffect(() => {
    if (!done) return;
    const gone = setTimeout(() => onGone?.(), FADE_MS);
    return () => clearTimeout(gone);
  }, [done, onGone]);

  const visibleText = reduceMotion ? phrase : phrase.slice(0, typed);

  return (
    <span
      className={styles.phrase}
      data-fading={isFadingOut || done ? "true" : undefined}
    >
      {/* Takes the room of the whole phrase, so the box does not grow while
          the text is typed */}
      <span className={styles.ghost} aria-hidden="true">
        {phrase}
      </span>
      <span className={styles.typed} aria-hidden="true">
        {visibleText}
        <span className={styles.caret} />
      </span>
      {/* Screen readers get each whole phrase once, not letter by letter */}
      <span className={styles.srOnly} aria-live="polite">
        {phrase}
      </span>
    </span>
  );
};

export default ColdStartPhrases;
