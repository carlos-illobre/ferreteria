// True while the board makes its way in (the columns and cards in cascade), then false so a later
// render does not replay it.
import { useEffect, useState } from "preact/hooks";

export const useEntering = (): boolean => {
  const [isEntering, setIsEntering] = useState(true);
  useEffect(() => {
    const timer = setTimeout(() => setIsEntering(false), 1400);
    return () => clearTimeout(timer);
  }, []);
  return isEntering;
};
