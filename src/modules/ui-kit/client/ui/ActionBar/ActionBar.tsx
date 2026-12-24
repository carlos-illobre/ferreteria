// Renders a phone screen's main action into the frame's ActionBarSlot, in one row.
import { createPortal, type ComponentChildren, type JSX } from "preact";
import { useLayoutEffect, useState } from "preact/hooks";
import styles from "./ActionBar.module.css";

export interface ActionBarProps {
  children: ComponentChildren;
}

export const ActionBar = ({ children }: ActionBarProps): JSX.Element | null => {
  const [slot, setSlot] = useState<Element | null>(null);
  useLayoutEffect(() => setSlot(document.querySelector("[data-action-bar]")), []);
  return slot && createPortal(<div class={styles.row}>{children}</div>, slot);
};
