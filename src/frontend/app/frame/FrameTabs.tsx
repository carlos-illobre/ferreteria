// CU-06
import type { JSX } from "preact";
import { useViewport } from "@modules/ui-kit/client/ui/index";
import { canDo } from "@domain/Access/canDo";
import { sectionOf } from "../sectionOf";
import { useGo } from "../useGo";
import { useSlidingInk } from "@modules/ui-kit/client/ui/Segmented/useSlidingInk";
import styles from "./FrameTabs.module.css";

export interface FrameTabsProps {
  screenId: string;
  // The screen whose tab is active (a product's is Productos).
  tabId: string;
}

// The tabs of a section, as a segmented switch: the active one is a filled pill that slides. The active tab
// also goes back to its list from a screen opened from it (docs/ux/lineamientos.md «Volver»). Only the tabs the
// person may open (RF-US-22); with fewer than two, nothing.
export const FrameTabs = ({ screenId, tabId }: FrameTabsProps): JSX.Element | null => {
  const tabs = (sectionOf(tabId)?.tabs ?? []).filter((tab) => canDo(...tab.permissions));
  const go = useGo();
  const { box: strip } = useSlidingInk<HTMLDivElement>(tabId, "[aria-selected=true]");
  const look = useViewport().isPhone.value ? styles.phone : styles.desktop;
  if (tabs.length < 2) return null;
  return (
    <nav class={`${styles.tabs} ${look}`} role="tablist" data-frame-tabs>
      <div ref={strip} class={styles.strip}>
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={tab.id === tabId}
            class={styles.tab}
            onClick={() => tab.id !== screenId && go(tab.id)}
          >
            {tab.name}
            {tab.count !== undefined && <span class={styles.count}>{tab.count}</span>}
          </button>
        ))}
        <span class={styles.ink} data-ink />
      </div>
    </nav>
  );
};
