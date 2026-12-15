import type { JSX } from "preact";
import { Icon, type IconName } from "@lib/ui/index";
import styles from "./SheetMessage.module.css";

export interface SheetMessageProps {
  icon: IconName;
  title?: string;
  text: string;
}

// The body of the entry's sheets: a pulsing badge, a title and one line.
export const SheetMessage = ({ icon, title, text }: SheetMessageProps): JSX.Element => (
  <div class={styles.message}>
    <div class={styles.badge}>
      <Icon name={icon} size="xl" />
    </div>
    {title && <div class={styles.title}>{title}</div>}
    <div class={styles.quiet}>{text}</div>
  </div>
);
