import { useSyncExternalStore } from "react";
import { getChoice, subscribe } from "./consent";

const useConsent = () => useSyncExternalStore(subscribe, getChoice);

export default useConsent;
