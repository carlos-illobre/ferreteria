import type { ComponentChildren, JSX } from "preact";
import { useRef } from "preact/hooks";
import { ActionBarSlot } from "@lib/ui/index";
import { BottomBar } from "./BottomBar";
import { CompactHead } from "./CompactHead";
import { HeaderButtons } from "./HeaderButtons";
import styles from "./PhoneFrame.module.css";

export interface PhoneFrameProps {
  screenId: string;
  title: string;
  children: ComponentChildren;
}

// The screen fades in when the bottom bar changes it, not when the app opens
// (docs/ux/maqueta/kit/phone-frame.js .nav-fade).
const useNavFade = (screenId: string): string => {
  const first = useRef(screenId);
  const hasMoved = useRef(false);
  hasMoved.current ||= screenId !== first.current;
  return hasMoved.current ? (styles.navFade ?? "") : "";
};

// The phone frame (docs/ux/maqueta/kit/phone-frame.js): title with the round buttons,
// the screen's action bar and the bottom bar.
export const PhoneFrame = ({ screenId, title, children }: PhoneFrameProps): JSX.Element => {
  const scroller = useRef<HTMLDivElement>(null);
  const fade = useNavFade(screenId);
  return (
    <div class={styles.device}>
      <CompactHead title={title} scroller={scroller} />
      <div ref={scroller} class={styles.scroll}>
        <header class={styles.head}>
          <div class={styles.titleRow}>
            <h1 class={styles.title}>{title}</h1>
            <HeaderButtons title={title} />
            {/* The screen's own actions go here (kit .ph-actions); empty, it still takes its gap. */}
            <div class={styles.actions} />
          </div>
        </header>
        <section key={screenId} class={`${styles.screen} ${fade}`}>
          {children}
        </section>
      </div>
      <ActionBarSlot />
      <BottomBar screenId={screenId} />
    </div>
  );
};
