// The phone frame: the app's bands on top (FrameBanners), the way back, the title with the round buttons,
// the screen's secondary actions in a row under it, the tabs (not on a screen opened from a list), the
// screen's action bar and the bottom bar.
import type { JSX } from "preact";
import { useRef } from "preact/hooks";
import { ActionBarSlot, Slot } from "@modules/ui-kit/client/ui/index";
import { BackLink } from "./BackLink";
import { BottomBar } from "./BottomBar";
import { CompactHead } from "./CompactHead";
import type { FrameProps } from "./frameProps";
import { FrameBanners } from "./FrameBanners";
import { FrameTabs } from "./FrameTabs";
import { HeaderButtons } from "./HeaderButtons";
import { ScreenLacking } from "./ScreenLacking";
import { ScreenLoadFailed } from "./ScreenLoadFailed";
import { useScreenEnter } from "./useScreenEnter";
import styles from "./PhoneFrame.module.css";

export const PhoneFrame = ({ screenId, tabId, title, back, children }: FrameProps): JSX.Element => {
  const scroller = useRef<HTMLDivElement>(null);
  // The screen fades in when the bottom bar changes it, not when the app opens.
  const fade = useScreenEnter(screenId, styles.navFade ?? "", false);
  return (
    <div class={styles.device}>
      <FrameBanners />
      <div class={styles.below}>
        <CompactHead title={title} scroller={scroller} />
        <div ref={scroller} class={styles.scroll}>
          <header class={styles.head}>
            {back && <BackLink {...back} />}
            <div class={styles.titleRow}>
              <h1 class={styles.title}>{title}</h1>
              {/* The screen's own buttons, before the eye («Lista | Tablero»), filled with
                Fill name="head-actions" like the desktop header. */}
              <Slot name="head-actions" class={styles.contents} />
              <HeaderButtons title={title} />
              {/* The actions spot: empty, it still takes its gap. */}
              <div class={styles.actions} />
            </div>
            <Slot name="head-more" class={styles.more} />
          </header>
          {!back && <FrameTabs screenId={screenId} tabId={tabId} />}
          <section key={screenId} class={`${styles.screen} ${fade}`}>
            <ScreenLacking screenId={screenId}>
              <ScreenLoadFailed>{children}</ScreenLoadFailed>
            </ScreenLacking>
          </section>
        </div>
      </div>
      <ActionBarSlot />
      <BottomBar screenId={tabId} />
    </div>
  );
};
