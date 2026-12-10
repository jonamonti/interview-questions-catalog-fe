import { useEffect, useState } from "react";

// A load is "slow" once it has lasted this long. Before that, nothing about
// loading is shown, so a normal or cached load has no flash of loading text.
export const SLOW_LOAD_MS = 2000;

// True once `isLoading` has stayed true for SLOW_LOAD_MS. It resets when the
// loading stops. The timer is cleared when the loading stops or the component
// goes away, so nothing runs afterwards.
const useSlowLoad = (isLoading: boolean) => {
  const [isSlow, setIsSlow] = useState(false);
  useEffect(() => {
    if (!isLoading) return;
    const timer = setTimeout(() => setIsSlow(true), SLOW_LOAD_MS);
    return () => {
      clearTimeout(timer);
      setIsSlow(false);
    };
  }, [isLoading]);
  return isSlow;
};

export default useSlowLoad;
