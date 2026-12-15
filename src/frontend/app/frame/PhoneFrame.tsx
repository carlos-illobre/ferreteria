import type { JSX } from "preact";
import { useRef } from "preact/hooks";
import { ActionBarSlot, Slot } from "@lib/ui/index";
import { BackLink } from "./BackLink";
import { BottomBar } from "./BottomBar";
import { CompactHead } from "./CompactHead";
import type { FrameProps } from "./frameProps";
import { FrameTabs } from "./FrameTabs";
import { HeaderButtons } from "./HeaderButtons";
import { useScreenEnter } from "./useScreenEnter";
import styles from "./PhoneFrame.module.css";

// The phone frame (docs/ux/maqueta/kit/phone-frame.js): the way back, the title with the round buttons,
// the screen's secondary actions in a row under it, the tabs (not on a screen opened from a list), the
// screen's action bar and the bottom bar.
export const PhoneFrame = ({ screenId, tabId, title, back, children }: FrameProps): JSX.Element => {
  const scroller = useRef<HTMLDivElement>(null);
  // The screen fades in when the bottom bar changes it, not when the app opens
  // (docs/ux/maqueta/kit/phone-frame.js .nav-fade).
  const fade = useScreenEnter(screenId, styles.navFade ?? "", false);
  return (
    <div class={styles.device}>
      <CompactHead title={title} scroller={scroller} />
      <div ref={scroller} class={styles.scroll}>
        <header class={styles.head}>
          {back && <BackLink {...back} />}
          <div class={styles.titleRow}>
            <h1 class={styles.title}>{title}</h1>
            {/* The screen's own buttons, before the eye (fb.js place(): «Lista | Tablero»), filled with
                Fill name="head-actions" like the desktop header. */}
            <Slot name="head-actions" class={styles.contents} />
            <HeaderButtons title={title} />
            {/* Kit .ph-actions: empty, it still takes its gap. */}
            <div class={styles.actions} />
          </div>
          <Slot name="head-more" class={styles.more} />
        </header>
        {!back && <FrameTabs screenId={screenId} tabId={tabId} />}
        <section key={screenId} class={`${styles.screen} ${fade}`}>
          {children}
        </section>
      </div>
      <ActionBarSlot />
      <BottomBar screenId={tabId} />
    </div>
  );
};
