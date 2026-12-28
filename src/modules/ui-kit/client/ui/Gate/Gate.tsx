// A layer that cannot be closed (no ✕, no Esc, no tap outside): what is under it stays as it is, dimmed
// and blurred, until the content lets the user through. A card on the computer, a sheet on the phone.
import { createPortal, type ComponentChildren, type JSX } from "preact";
import { useEffect, useLayoutEffect, useRef, useState } from "preact/hooks";
import { useExit } from "../useExit/useExit";
import { useLayer } from "../useLayer/useLayer";
import { inertBelow } from "./inertBelow";
import styles from "./Gate.module.css";

export interface GateProps {
  label: string;
  children: ComponentChildren;
}

const noop = (): void => undefined;

export const Gate = ({ label, children }: GateProps): JSX.Element => {
  const [isIn, setIsIn] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  // On top of the layers: Esc closes none of them while the gate is up, nor one that opens later.
  useLayer(noop, { isGate: true });
  useLayoutEffect(() => inertBelow([box.current, backdrop.current]), []);
  useExit(backdrop, { isIn: styles.isIn, ms: 320 });
  useExit(box, { isIn: styles.isIn, isOut: styles.isOut, ms: 320 });
  useEffect(() => {
    const frame = requestAnimationFrame(() => setIsIn(true));
    return () => cancelAnimationFrame(frame);
  }, []);
  const state = isIn ? styles.isIn : "";
  return createPortal(
    <>
      <div ref={backdrop} class={`${styles.backdrop} ${state}`} />
      <div ref={box} class={`${styles.box} ${state}`} role="dialog" aria-modal="true" aria-label={label}>
        {children}
      </div>
    </>,
    document.body,
  );
};
