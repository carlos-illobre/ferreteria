// RF-US-22: the rows of tabs over a screen, only the ones the person may open: its section's and, when its tab has tabs
// of its own, that tab's. A row of one is none: there is nothing to choose.
import { holdsScreen } from "./holdsScreen";
import { sectionOf } from "./sectionOf";
import { shownEntry } from "./shownEntry";
import type { FrameSetup, MenuTab } from "./types";

export const openTabs = <T extends object>(
  setup: Pick<FrameSetup<T>, "menu" | "screens" | "canOpen">,
  screenId: string,
): MenuTab[][] => {
  const shown = (tabs: MenuTab<T>[] = []): MenuTab<T>[] =>
    tabs.map((tab) => shownEntry<T, MenuTab<T>>(tab, setup.canOpen)).filter((tab) => tab !== null);
  const outer = shown(sectionOf(setup, screenId)?.tabs);
  const inner = outer.find((tab) => tab.tabs && holdsScreen(tab, screenId))?.tabs ?? [];
  return [outer, inner].filter((row) => row.length > 1);
};
