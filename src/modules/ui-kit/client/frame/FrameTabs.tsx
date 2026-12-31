// CU-06
import type { JSX } from "preact";
import { useViewport } from "../ui/index";
import { useSlidingInk } from "../ui/Segmented/useSlidingInk";
import type { FrameParts } from "./frameProps";
import type { MenuTab } from "./types";
import styles from "./FrameTabs.module.css";

export interface FrameTabsProps {
  parts: FrameParts;
  screenId: string;
  // The screen whose tab is active (a product's is Productos).
  tabId: string;
}

const Row = ({ parts, screenId, tabId, tabs }: FrameTabsProps & { tabs: MenuTab[] }): JSX.Element => {
  const go = parts.useGo();
  const { box: strip } = useSlidingInk<HTMLDivElement>(tabId, "[aria-selected=true]");
  return (
    <div ref={strip} class={styles.strip} role="tablist" data-tabs>
      {tabs.map((tab, index) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={tab.id === tabId}
          class={styles.tab}
          data-shortcut={parts.tabShortcut?.(index + 1)}
          onClick={() => tab.id !== screenId && go(tab.id)}
        >
          {tab.name}
          {tab.count !== undefined && <span class={styles.count}>{tab.count}</span>}
        </button>
      ))}
      <span class={styles.ink} data-ink />
    </div>
  );
};

// The tabs of a section, as a segmented switch: the active one is a filled pill that slides. The active tab
// also goes back to its list from a screen opened from it (docs/ux/lineamientos.md «Volver»). Only the tabs the person
// may open (RF-US-22); with fewer than two, nothing.
export const FrameTabs = (props: FrameTabsProps): JSX.Element | null => {
  const tabs = props.parts.openTabs(props.tabId);
  const look = useViewport().isPhone.value ? styles.phone : styles.desktop;
  if (!tabs.length) return null;
  return (
    <nav class={`${styles.tabs} ${look}`} data-frame-tabs>
      <Row {...props} tabs={tabs} />
    </nav>
  );
};
