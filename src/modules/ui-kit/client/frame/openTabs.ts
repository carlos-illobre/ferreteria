// RF-US-22: the tabs over a screen, its section's, only the ones the person may open. One alone is none: there is nothing
// to choose.
import { sectionOf } from "./sectionOf";
import type { FrameSetup, MenuTab } from "./types";

export const openTabs = <T extends object>(
  setup: Pick<FrameSetup<T>, "menu" | "screens" | "canOpen">,
  screenId: string,
): MenuTab<T>[] => {
  const tabs = sectionOf(setup, screenId)?.tabs?.filter(setup.canOpen) ?? [];
  return tabs.length > 1 ? tabs : [];
};
