// RF-US-22: the menu as the signed-in person sees it: only the screens they may open. Read while rendering, so it
// follows the permissions (RF-US-24).
import { shownSections } from "@modules/ui-kit/client/frame/shownSections";
import type { MenuSection } from "@modules/ui-kit/client/frame/types";
import { canOpen } from "./canOpen";
import { menu, type MenuOpener } from "./menu";

export const shownMenu = (): MenuSection<MenuOpener>[] => shownSections(menu, canOpen);
