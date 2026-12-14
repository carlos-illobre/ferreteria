import { useEffect, useState } from "preact/hooks";

// True only once the flag has stayed on for the delay: nothing shows for a quick wait
// (docs/ux/lineamientos.md, «nada antes de 300 ms; después, la ruedita»).
export const useAfterDelay = (isOn: boolean, delay = 300): boolean => {
  const [isLate, setIsLate] = useState(false);
  useEffect(() => {
    if (!isOn) return setIsLate(false);
    const timer = setTimeout(() => setIsLate(true), delay);
    return () => clearTimeout(timer);
  }, [isOn]);
  return isLate;
};
