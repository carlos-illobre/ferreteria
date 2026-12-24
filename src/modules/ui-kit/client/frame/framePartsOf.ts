// ADR-0055 §2: the host's setup as the frame's pieces use it: the menu with what the person may open, and the way to a
// screen by its id.
import type { FrameParts } from "./frameProps";
import { goToScreen } from "./goToScreen";
import { sectionOf } from "./sectionOf";
import { shownSections } from "./shownSections";
import type { FrameSetup } from "./types";

export const framePartsOf = <T extends object>(setup: FrameSetup<T>): FrameParts => ({
  ...setup,
  sections: () => shownSections(setup.menu, setup.canOpen),
  sectionOf: (screenId) => sectionOf(setup, screenId),
  // Of the whole section, also when the screen that is open may not be opened.
  openTabs: (screenId) => (sectionOf(setup, screenId)?.tabs ?? []).filter((tab) => setup.canOpen(tab)),
  useGo: () => goToScreen(setup.screens, setup.useNavigate()),
});
