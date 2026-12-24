// The desktop frame: side menu, the app's bands (FrameBanners), header with the title and the
// always-visible buttons, the section's tabs and the screen.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { sessionValue } from "@modules/ui-kit/client/storage/sessionValue";
import { Slot } from "@modules/ui-kit/client/ui/index";
import { BackLink } from "./BackLink";
import type { FrameProps } from "./frameProps";
import { FrameBanners } from "./FrameBanners";
import { FrameTabs } from "./FrameTabs";
import { HeaderButtons } from "./HeaderButtons";
import { ScreenLacking } from "./ScreenLacking";
import { ScreenLoadFailed } from "./ScreenLoadFailed";
import { Sidebar } from "./Sidebar";
import { useScreenEnter } from "./useScreenEnter";
import styles from "./DesktopFrame.module.css";

const KEY = "frame-collapsed";

// The title, with the way back above it, and the screen's secondary actions next to it (no «…» menu,
// docs/ux/lineamientos.md); its own buttons go before the ones always there.
const Header = ({ title, back }: Pick<FrameProps, "title" | "back">): JSX.Element => (
  <header class={styles.header}>
    <div class={styles.titles}>
      {back && <BackLink {...back} />}
      <h1 class={styles.title}>{title}</h1>
    </div>
    <Slot name="head-more" class={styles.more} />
    <div class={styles.actions}>
      <Slot name="head-actions" class={styles.contents} />
      <HeaderButtons title={title} />
    </div>
  </header>
);

export const DesktopFrame = ({ screenId, tabId, title, back, children }: FrameProps): JSX.Element => {
  const [isCollapsed, setIsCollapsed] = useState(sessionValue.read(KEY) === "1");
  const enter = useScreenEnter(screenId, styles.enters ?? "", true);
  const toggle = (): void => {
    sessionValue.write(KEY, isCollapsed ? "0" : "1");
    setIsCollapsed(!isCollapsed);
  };
  return (
    <div class={`${styles.app} ${isCollapsed ? styles.isCollapsed : ""}`}>
      <Sidebar screenId={tabId} isCollapsed={isCollapsed} onToggle={toggle} />
      <div class={styles.main}>
        <FrameBanners />
        <Header title={title} back={back} />
        <FrameTabs screenId={screenId} tabId={tabId} />
        <section key={screenId} class={`${styles.screen} ${enter}`}>
          <ScreenLacking screenId={screenId}>
            <ScreenLoadFailed>{children}</ScreenLoadFailed>
          </ScreenLacking>
        </section>
      </div>
    </div>
  );
};
