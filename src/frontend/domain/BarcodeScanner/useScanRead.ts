import { useEffect, useRef, useState } from "preact/hooks";
import type { ScanVia } from "./scanVia";

// How long the simulated camera takes to read (docs/ux/maqueta/fb.js FB.scan).
const READ_MS: Record<ScanVia, number> = { own: 1500, computer: 2600, phone: 2400 };
// The read code stays in sight a moment before the window moves on.
const SHOWN_MS = 450;

// Reads a code with the chosen camera; switching cameras starts over. Returns whether it was read.
export const useScanRead = (via: ScanVia, onRead: () => void): boolean => {
  const [isRead, setIsRead] = useState(false);
  const latest = useRef(onRead);
  latest.current = onRead;
  useEffect(() => {
    const read = setTimeout(() => setIsRead(true), READ_MS[via]);
    const done = setTimeout(() => latest.current(), READ_MS[via] + SHOWN_MS);
    return () => {
      clearTimeout(read);
      clearTimeout(done);
    };
  }, [via]);
  return isRead;
};
