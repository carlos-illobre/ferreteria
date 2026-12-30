// CU-26 RF-RS-74 RF-RS-49: the pages of a PDF drawn at the size they are seen, again when it changes, and out of the memory on closing.
import { useLayoutEffect, useMemo, useState } from "preact/hooks";
import { pdfPages } from "@lib/pdf/pdfPages";
import { createPageHold } from "../createPageHold";
import { createRedraw } from "../createRedraw";

export interface SharpPages {
  shown: string[];
  drawAt: (width: number) => void;
}

export const useSharpPages = ({ file, pages }: { file: Blob; pages: string[] }): SharpPages => {
  const [shown, setShown] = useState(pages);
  const { hold, closing, redraw } = useMemo(() => {
    const parts = { hold: createPageHold(), closing: new AbortController() };
    return {
      ...parts,
      redraw: createRedraw({
        draw: (width) => pdfPages(file, { width, signal: parts.closing.signal }),
        show: (pictures) => setShown(parts.hold.keep(pictures)),
      }),
    };
  }, []);
  useLayoutEffect(
    () => () => {
      closing.abort();
      hold.release();
    },
    [],
  );
  return { shown, drawAt: (width) => void redraw(width) };
};
