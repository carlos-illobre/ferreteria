import type { ComponentChildren, JSX } from "preact";
import { Icon, type IconName } from "../Icon/Icon";
import styles from "./Banner.module.css";

export interface BannerProps {
  // Kept mounted: it opens and closes by growing and shrinking, pushing what is under it.
  isShown: boolean;
  tone: "urgent" | "info" | "success";
  icon: IconName;
  children: ComponentChildren;
  // A button at the end of the band.
  action?: ComponentChildren;
}

// A band fixed at the top of the frame for what concerns the whole app (no connection, a new version).
// A change of tone or text while shown fades its colors and lets the new line come up.
export const Banner = ({ isShown, tone, icon, children, action }: BannerProps): JSX.Element => (
  <div
    class={`${styles.banner} ${styles[tone] ?? ""} ${isShown ? styles.isShown : ""}`}
    role="status"
    aria-hidden={!isShown}
    inert={!isShown}
  >
    <div class={styles.clip}>
      <div class={styles.band}>
        <span key={icon} class={styles.icon}>
          <Icon name={icon} size="s" />
        </span>
        <span key={tone} class={styles.text}>
          {children}
        </span>
        {action}
      </div>
    </div>
  </div>
);
