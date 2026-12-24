// CU-01
// lineamientos «Ingreso en la computadora» [SI]: the phone shows the real phone Vender (the app itself,
// in a frame as wide as a phone), selling and charging by itself in a loop. Inert: it is only a sample.
import type { JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { isMotionReduced } from "@modules/ui-kit/client/motion/isMotionReduced";
import { runSellDemo } from "./runSellDemo";
import styles from "./DemoPhone.module.css";

// The frame follows this page's mode, palette and motion (attributes on <html>, ADR-0007).
const MIRRORED = ["data-theme", "data-palette", "data-motion"];

const mirrorTheme = (frame: HTMLIFrameElement): void => {
  const inner = frame.contentDocument?.documentElement;
  if (!inner) return;
  MIRRORED.forEach((name) => {
    const value = document.documentElement.getAttribute(name);
    if (value === null) inner.removeAttribute(name);
    else inner.setAttribute(name, value);
  });
};

const useMirroredTheme = (frame: HTMLIFrameElement | null): void =>
  useEffect(() => {
    if (!frame) return;
    mirrorTheme(frame);
    const observer = new MutationObserver(() => mirrorTheme(frame));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: MIRRORED });
    return () => observer.disconnect();
  }, [frame]);

// Vender opened through the app's root with ?p= (app/restoreDeepLink, ADR-0011): on GitHub Pages an inner
// path would first answer 404.
const SELL = `${import.meta.env.BASE_URL}?p=${encodeURIComponent("/sell")}&demo=1`;

// With motion off the sample stays still, showing the sale as it is.
const useSellDemo = (frame: HTMLIFrameElement | null): void =>
  useEffect(() => {
    if (!frame || isMotionReduced()) return;
    const stop = new AbortController();
    void runSellDemo(frame, stop.signal);
    return () => stop.abort();
  }, [frame]);

export const DemoPhone = (): JSX.Element => {
  const ref = useRef<HTMLIFrameElement>(null);
  const [loaded, setLoaded] = useState<HTMLIFrameElement | null>(null);
  useMirroredTheme(loaded);
  useSellDemo(loaded);
  return (
    <>
      <div class={styles.shadow} aria-hidden="true" />
      <div class={styles.phone} aria-hidden="true">
        <div class={styles.screen}>
          <iframe
            ref={ref}
            class={`${styles.frame} ${loaded ? styles.isReady : ""}`}
            src={SELL}
            title="Muestra: vender desde el celular"
            tabIndex={-1}
            inert
            onLoad={() => setLoaded(ref.current)}
          />
        </div>
      </div>
    </>
  );
};
