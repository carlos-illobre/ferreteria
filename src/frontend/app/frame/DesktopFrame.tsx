import type { ComponentChildren, JSX } from "preact";
import { useState } from "preact/hooks";
import { HeaderButtons } from "./HeaderButtons";
import { Sidebar } from "./Sidebar";
import { useScreenEnter } from "./useScreenEnter";
import styles from "./DesktopFrame.module.css";

export interface DesktopFrameProps {
  screenId: string;
  title: string;
  children: ComponentChildren;
}

const KEY = "frame-collapsed";

// The desktop frame (docs/ux/maqueta/kit/frame.js): side menu, header with the title and the
// always-visible buttons, and the screen.
export const DesktopFrame = ({ screenId, title, children }: DesktopFrameProps): JSX.Element => {
  const [isCollapsed, setIsCollapsed] = useState(sessionStorage.getItem(KEY) === "1");
  const enter = useScreenEnter(screenId, styles.enters ?? "", true);
  const toggle = (): void => {
    sessionStorage.setItem(KEY, isCollapsed ? "0" : "1");
    setIsCollapsed(!isCollapsed);
  };
  return (
    <div class={`${styles.app} ${isCollapsed ? styles.isCollapsed : ""}`}>
      <Sidebar screenId={screenId} isCollapsed={isCollapsed} onToggle={toggle} />
      <div class={styles.main}>
        <header class={styles.header}>
          <h1 class={styles.title}>{title}</h1>
          <div class={styles.actions}>
            <HeaderButtons title={title} />
          </div>
        </header>
        <section key={screenId} class={`${styles.screen} ${enter}`}>
          {children}
        </section>
      </div>
    </div>
  );
};
