// The phone frame: the host's bands on top (FrameBands), the way back, the title with the round buttons,
// the screen's secondary actions in a row under it, the tabs (not on a screen opened from a list), the
// screen's action bar and the bottom bar.
import type { JSX } from "preact";
import { useRef } from "preact/hooks";
import { ActionBarSlot, MoreBelow, Slot } from "../ui/index";
import { BackLink } from "./BackLink";
import { BottomBar } from "./BottomBar";
import { CompactHead } from "./CompactHead";
import type { FrameProps } from "./frameProps";
import { FrameBands } from "./FrameBands";
import { FrameTabs } from "./FrameTabs";
import { useScreenEnter } from "./useScreenEnter";
import styles from "./PhoneFrame.module.css";

export const PhoneFrame = ({ parts, screenId, tabId, title, back, children }: FrameProps): JSX.Element => {
  const scroller = useRef<HTMLDivElement>(null);
  // The screen fades in when the bottom bar changes it, not when the app opens.
  const fade = useScreenEnter(screenId, styles.navFade ?? "", false);
  return (
    <div class={styles.device}>
      <FrameBands Bands={parts.Bands} />
      <div class={styles.below}>
        <CompactHead title={title} scroller={scroller} />
        <div ref={scroller} class={styles.scroll}>
          <header class={styles.head}>
            {back && <BackLink parts={parts} {...back} />}
            <div class={styles.titleRow}>
              <h1 class={styles.title}>{title}</h1>
              {/* The screen's own buttons, before the eye («Lista | Tablero»), filled with
                Fill name="head-actions" like the desktop header. */}
              <Slot name="head-actions" class={styles.contents} />
              <parts.HeaderButtons title={title} />
              {/* The actions spot: empty, it still takes its gap. */}
              <div class={styles.actions} />
            </div>
            <Slot name="head-more" class={styles.more} />
          </header>
          {!back && <FrameTabs parts={parts} screenId={screenId} tabId={tabId} />}
          <section key={screenId} class={`${styles.screen} ${fade}`}>
            <parts.ScreenBody screenId={screenId}>{children}</parts.ScreenBody>
          </section>
        </div>
        <MoreBelow over="page" />
      </div>
      <ActionBarSlot />
      <BottomBar parts={parts} screenId={tabId} />
    </div>
  );
};
