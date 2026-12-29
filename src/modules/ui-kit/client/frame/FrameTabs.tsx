// CU-06
import type { JSX } from "preact";
import { useViewport } from "../ui/index";
import { useSlidingInk } from "../ui/Segmented/useSlidingInk";
import { firstScreenOf } from "./firstScreenOf";
import type { FrameParts } from "./frameProps";
import { holdsScreen } from "./holdsScreen";
import type { MenuTab } from "./types";
import styles from "./FrameTabs.module.css";

export interface FrameTabsProps {
  parts: FrameParts;
  screenId: string;
  // The screen whose tab is active (a product's is Productos).
  tabId: string;
}

interface RowProps extends FrameTabsProps {
  tabs: MenuTab[];
  // How many tabs come before, in the row above: their shortcuts go on from there.
  before: number;
}

const Row = ({ parts, screenId, tabId, tabs, before }: RowProps): JSX.Element => {
  const go = parts.useGo();
  const { box: strip } = useSlidingInk<HTMLDivElement>(tabId, "[aria-selected=true]");
  const open = (tab: MenuTab): void => {
    const first = firstScreenOf(tab);
    if (first !== screenId) go(first);
  };
  return (
    <div ref={strip} class={styles.strip} role="tablist">
      {tabs.map((tab, index) => (
        <button
          key={tab.id}
          type="button"
          role="tab"
          aria-selected={holdsScreen(tab, tabId)}
          class={styles.tab}
          data-shortcut={parts.tabShortcut?.(before + index + 1)}
          onClick={() => open(tab)}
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
// also goes back to its list from a screen opened from it (docs/ux/lineamientos.md «Volver»). A tab with tabs of its
// own shows them in a row below. Only the tabs the person may open (RF-US-22); with fewer than two, nothing.
export const FrameTabs = (props: FrameTabsProps): JSX.Element | null => {
  const [outer, inner] = props.parts.openTabs(props.tabId);
  const look = useViewport().isPhone.value ? styles.phone : styles.desktop;
  if (!outer) return null;
  return (
    <nav class={`${styles.tabs} ${look}`} data-frame-tabs data-tabs>
      <Row {...props} tabs={outer} before={0} />
      {inner && <Row {...props} tabs={inner} before={outer.length} />}
    </nav>
  );
};
