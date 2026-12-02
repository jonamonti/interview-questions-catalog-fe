import { useSyncExternalStore } from "react";

// Same breakpoint as the layout in HomePage.module.css
const PHONE_QUERY = "(max-width: 900px)";

const subscribe = (onChange: () => void) => {
  const media = window.matchMedia(PHONE_QUERY);
  media.addEventListener("change", onChange);
  return () => media.removeEventListener("change", onChange);
};

const useIsPhone = () =>
  useSyncExternalStore(
    subscribe,
    () => window.matchMedia(PHONE_QUERY).matches,
    () => false,
  );

export default useIsPhone;
