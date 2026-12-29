// RF-GE-03: the connection came back a moment ago.
import { useEffect, useRef, useState } from "preact/hooks";

const BACK_MS = 2600;

// True for a moment after the connection comes back: the band turns green before it closes.
export const useBackOnline = (isOffline: boolean): boolean => {
  const [isBack, setIsBack] = useState(false);
  const wasOffline = useRef(isOffline);
  useEffect(() => {
    const isBackNow = wasOffline.current && !isOffline;
    wasOffline.current = isOffline;
    if (!isBackNow) return setIsBack(false);
    setIsBack(true);
    const timer = setTimeout(() => setIsBack(false), BACK_MS);
    return () => clearTimeout(timer);
  }, [isOffline]);
  return isBack;
};
