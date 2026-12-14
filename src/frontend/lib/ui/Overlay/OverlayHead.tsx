import type { JSX } from "preact";
import { Icon, type IconName } from "../Icon/Icon";
import styles from "./OverlayHead.module.css";

export interface OverlayHeadProps {
  title: string;
  subtitle?: string | undefined;
  icon?: IconName | undefined;
  closeLabel: string;
  isSheet: boolean;
  onClose: () => void;
}

// Icon, title (with an optional subtitle) and the close cross of a dialog or a sheet.
export const OverlayHead = ({
  title,
  subtitle,
  icon,
  closeLabel,
  isSheet,
  onClose,
}: OverlayHeadProps): JSX.Element => (
  <div class={`${styles.head} ${isSheet ? styles.sheet : ""}`}>
    {icon && (
      <div class={styles.icon}>
        <Icon name={icon} />
      </div>
    )}
    <div class={styles.titles}>
      <h2 class={styles.title}>{title}</h2>
      {subtitle && <p class={styles.subtitle}>{subtitle}</p>}
    </div>
    <button type="button" class={styles.close} aria-label={closeLabel} onClick={onClose}>
      <Icon name="x" size={isSheet ? "s" : "m"} />
    </button>
  </div>
);
