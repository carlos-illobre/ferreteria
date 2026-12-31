// RF-VE-01 RF-US-06 RF-IN-11: with the linked phone, the computer waits for what it reads or photographs.
import type { ComponentChildren, JSX } from "preact";
import { Tile } from "@modules/ui-kit/client/ui/index";
import styles from "./BarcodeScanner.module.css";

export interface PhoneWaitProps {
  title: string;
  // It arrived.
  isRead?: boolean;
  children: ComponentChildren;
  // A button under it.
  action?: ComponentChildren;
}

export const PhoneWait = ({ title, isRead = false, children, action }: PhoneWaitProps): JSX.Element => (
  <div class={`${styles.wait} ${isRead ? styles.isRead : ""}`}>
    <Tile icon="smartphone" tone="action" iconSize="l" class={styles.tile} />
    <div class={styles.section}>{title}</div>
    <span class={styles.quiet}>{children}</span>
    {action}
  </div>
);
