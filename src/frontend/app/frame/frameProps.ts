// ADR-0009: what the computer's and the phone's frames take from the current screen.
import type { ComponentChildren } from "preact";

export interface FrameProps {
  screenId: string;
  // The screen whose section and tab are active: the list a screen was opened from.
  tabId: string;
  title: string;
  back: { label: string; screenId: string } | undefined;
  children: ComponentChildren;
}
