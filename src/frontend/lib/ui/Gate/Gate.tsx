// A layer that cannot be closed (no ✕, no Esc, no tap outside): what is under it stays as it is, dimmed
// and blurred, until the content lets the user through. A card on the computer, a sheet on the phone.
import { createPortal, type ComponentChildren, type JSX } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";
import { useExit } from "../useExit/useExit";
import { useLayer } from "../useLayer/useLayer";
import styles from "./Gate.module.css";

export interface GateProps {
  label: string;
  children: ComponentChildren;
}

const noop = (): void => undefined;

// What is under the gate cannot be reached (focus, clicks, screen readers) until it opens.
const useInertBelow = (gate: { current: HTMLElement | null }[]): void => {
  useEffect(() => {
    const own = gate.map((ref) => ref.current);
    const below = [...document.body.children].filter(
      (each): each is HTMLElement => each instanceof HTMLElement && !own.includes(each) && !each.inert,
    );
    below.forEach((each) => (each.inert = true));
    return () => below.forEach((each) => (each.inert = false));
  }, []);
};

export const Gate = ({ label, children }: GateProps): JSX.Element => {
  const [isIn, setIsIn] = useState(false);
  const box = useRef<HTMLDivElement>(null);
  const backdrop = useRef<HTMLDivElement>(null);
  // On top of the layers: Esc closes none of them while the gate is up.
  useLayer(noop);
  useInertBelow([box, backdrop]);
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
