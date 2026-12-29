// ADR-0009: what the computer's and the phone's frames take from the host and from the current screen.
import type { ComponentChildren } from "preact";
import type { FrameSetup, MenuSection, MenuTab } from "./types";

// The host's setup, ready to draw (framePartsOf).
export interface FrameParts extends Pick<
  FrameSetup,
  "brand" | "tabShortcut" | "Bands" | "HeaderButtons" | "SidebarFoot" | "useMoreFoot" | "ScreenBody"
> {
  // The menu, only what the person may open.
  sections: () => MenuSection[];
  // The section of a screen, and its rows of tabs the person may open: the section's and, inside a tab that has its
  // own, that tab's.
  sectionOf: (screenId: string) => MenuSection | undefined;
  openTabs: (screenId: string) => MenuTab[][];
  useGo: () => (screenId: string) => void;
}

export interface FrameView {
  screenId: string;
  // The screen whose section and tab are active: the list a screen was opened from.
  tabId: string;
  title: string;
  back: { label: string; screenId: string } | undefined;
}

export interface FrameProps extends FrameView {
  parts: FrameParts;
  children: ComponentChildren;
}
