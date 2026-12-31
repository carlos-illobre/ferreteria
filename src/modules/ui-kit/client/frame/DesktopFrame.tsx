// The desktop frame: side menu, the host's bands (FrameBands), header with the title and the
// always-visible buttons, the section's tabs and the screen.
import type { JSX } from "preact";
import { MoreBelow, Slot } from "../ui/index";
import { BackLink } from "./BackLink";
import type { FrameProps } from "./frameProps";
import { FrameBands } from "./FrameBands";
import { FrameTabs } from "./FrameTabs";
import { Sidebar } from "./Sidebar";
import { useMenuFold } from "./useMenuFold";
import { useScreenEnter } from "./useScreenEnter";
import styles from "./DesktopFrame.module.css";

// The title, with the way back above it, and the screen's secondary actions next to it (no «…» menu,
// docs/ux/lineamientos.md); its own buttons go before the ones always there.
const Header = ({ parts, title, back }: Pick<FrameProps, "parts" | "title" | "back">): JSX.Element => (
  <header class={styles.header}>
    <div class={styles.titles}>
      {back && <BackLink parts={parts} {...back} />}
      <h1 class={styles.title}>{title}</h1>
    </div>
    <Slot name="head-more" class={styles.more} />
    <div class={styles.actions}>
      <Slot name="head-actions" class={styles.contents} />
      <parts.HeaderButtons title={title} />
    </div>
  </header>
);

export const DesktopFrame = ({ parts, screenId, tabId, title, back, children }: FrameProps): JSX.Element => {
  const [isCollapsed, toggle] = useMenuFold();
  const enter = useScreenEnter(screenId, styles.enters ?? "", true);
  return (
    <div class={`${styles.app} ${isCollapsed ? styles.isCollapsed : ""}`}>
      <Sidebar parts={parts} screenId={tabId} isCollapsed={isCollapsed} onToggle={toggle} />
      <div class={styles.main}>
        <FrameBands Bands={parts.Bands} />
        <Header parts={parts} title={title} back={back} />
        <FrameTabs parts={parts} screenId={screenId} tabId={tabId} />
        <section key={screenId} class={`${styles.screen} ${enter}`} data-screen>
          <parts.ScreenBody screenId={screenId}>{children}</parts.ScreenBody>
        </section>
        <MoreBelow over="page" />
      </div>
    </div>
  );
};
