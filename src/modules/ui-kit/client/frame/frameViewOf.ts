// CU-06, ADR-0055 §2: what the frame shows of the current screen: its title (or the one it gives itself), its tab and,
// for a screen opened from a list, the way back to it.
import { screenTitle } from "../ui/useScreenTitle/screenTitle";
import { findFrameScreen } from "./findFrameScreen";
import type { FrameView } from "./frameProps";
import type { FrameScreen, FrameSetup } from "./types";

// The way back of a screen opened from a list: to that list.
const backOf = (screens: FrameScreen[], parent: string | undefined): FrameView["back"] => {
  const list = screens.find((screen) => screen.id === parent);
  return list && { label: list.title, screenId: list.id };
};

export const frameViewOf = (
  { screens, brand }: Pick<FrameSetup, "screens" | "brand">,
  path: string,
): FrameView => {
  const none: Pick<FrameScreen, "id" | "title" | "parent"> = { id: "", title: brand.name };
  const { id, title, parent } = findFrameScreen(screens, path) ?? none;
  return {
    screenId: id,
    tabId: parent ?? id,
    title: screenTitle.value ?? title,
    back: backOf(screens, parent),
  };
};
