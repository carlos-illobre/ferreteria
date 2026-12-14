import type { ComponentChildren, JSX } from "preact";
import { BottomBar } from "./BottomBar";
import { HeaderButtons } from "./HeaderButtons";
import styles from "./PhoneFrame.module.css";

export interface PhoneFrameProps {
  screenId: string;
  title: string;
  children: ComponentChildren;
}

// The phone frame (docs/ux/maqueta/kit/phone-frame.js): title with the round buttons and the bottom bar.
export const PhoneFrame = ({ screenId, title, children }: PhoneFrameProps): JSX.Element => (
  <div class={styles.device}>
    <div class={styles.scroll}>
      <header class={styles.head}>
        <div class={styles.titleRow}>
          <h1 class={styles.title}>{title}</h1>
          <HeaderButtons title={title} />
          {/* The screen's own actions go here (kit .ph-actions); empty, it still takes its gap. */}
          <div class={styles.actions} />
        </div>
      </header>
      <section key={screenId} class={styles.screen}>
        {children}
      </section>
    </div>
    <BottomBar screenId={screenId} />
  </div>
);
