import { useEffect, useRef, useState, type Ref } from "react";
import SearchField from "../SearchField/SearchField";

const DEBOUNCE_MS = 300;

type Props = {
  value: string;
  onChange: (value: string) => void;
  // To move focus into the box from outside (after Clear)
  inputRef?: Ref<HTMLInputElement>;
};

// A search field that keeps what the visitor types in its own state and tells
// the page only after a pause, so each keystroke does not make a request.
// When `value` changes from outside (Clear filters, back button), the text
// follows it.
const SearchBox = ({ value, onChange, inputRef }: Props) => {
  const [draft, setDraft] = useState(value);
  // Always the latest callback, without restarting the timer when it changes
  const onChangeRef = useRef(onChange);
  useEffect(() => {
    onChangeRef.current = onChange;
  });

  // When the value changes from outside, the text follows it. This is done
  // while rendering (not in an effect) so the box never shows a stale text.
  const [previousValue, setPreviousValue] = useState(value);
  if (value !== previousValue) {
    setPreviousValue(value);
    setDraft(value);
  }

  useEffect(() => {
    if (draft === value) return;
    const timer = setTimeout(() => onChangeRef.current(draft), DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [draft, value]);

  return (
    <SearchField
      ref={inputRef}
      label="Search questions"
      placeholder="I was asked about…"
      value={draft}
      maxLength={100}
      autoComplete="off"
      onChange={(event) => setDraft(event.target.value)}
    />
  );
};

export default SearchBox;
