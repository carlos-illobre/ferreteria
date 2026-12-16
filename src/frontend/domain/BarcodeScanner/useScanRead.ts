import { useEffect, useRef, useState } from "preact/hooks";
import type { ScanVia } from "./scanVia";

// How long the simulated camera takes to read.
const READ_MS: Record<ScanVia, number> = { own: 1500, computer: 2600, phone: 2400 };
// The read code stays in sight a moment before the window moves on.
const SHOWN_MS = 450;

// Reads a code with the chosen camera; switching cameras starts over. Returns whether it was read. A
// blocked camera reads nothing (RF-GE-06).
export const useScanRead = (via: ScanVia, onRead: () => void, isBlocked = false): boolean => {
  const [isRead, setIsRead] = useState(false);
  const latest = useRef(onRead);
  latest.current = onRead;
  useEffect(() => {
    if (isBlocked) return undefined;
    const read = setTimeout(() => setIsRead(true), READ_MS[via]);
    const done = setTimeout(() => latest.current(), READ_MS[via] + SHOWN_MS);
    return () => {
      clearTimeout(read);
      clearTimeout(done);
    };
  }, [via, isBlocked]);
  return isRead;
};
