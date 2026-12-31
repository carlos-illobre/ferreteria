// A floating card next to its anchor; a click outside it (or Esc) closes it.
import { createPortal, type ComponentChildren, type JSX } from "preact";
import { useLayoutEffect, useRef, useState } from "preact/hooks";
import { useExit } from "../useExit/useExit";
import { useLayer } from "../useLayer/useLayer";
import { placePopover, type PopoverPlacement } from "./placePopover";
import { useSameSide } from "./useSameSide";
import styles from "./Popover.module.css";

export interface PopoverProps extends PopoverPlacement {
  anchor: Element;
  children: ComponentChildren;
  width?: number;
  role?: "dialog" | "menu" | "group";
  onClose: () => void;
}

export const Popover = (props: PopoverProps): JSX.Element => {
  const { anchor, children, width, role = "dialog", onClose } = props;
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"" | "up" | "in">("");
  useLayer(onClose);
  useExit(ref, { isIn: styles.in, isOut: styles.out, ms: 160 });
  useLayoutEffect(() => {
    if (ref.current) setState(placePopover(anchor, ref.current, props) ? "up" : "");
    requestAnimationFrame(() => setState("in"));
  }, [anchor]);
  useSameSide(ref, anchor, props);
  useLayoutEffect(() => {
    const onDown = (event: MouseEvent): void => {
      const target = event.target as Node;
      if (!ref.current?.contains(target) && !anchor.contains(target)) onClose();
    };
    document.addEventListener("mousedown", onDown);
    return () => document.removeEventListener("mousedown", onDown);
  }, [anchor, onClose]);
  return createPortal(
    <div
      ref={ref}
      role={role}
      class={`${styles.popover} ${styles[state] ?? ""}`}
      style={width === undefined ? undefined : { "--width": `${width}px` }}
    >
      {children}
    </div>,
    document.body,
  );
};
