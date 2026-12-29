// The menu section a screen belongs to: the section itself, the one that has it as a tab, or its
// parent's (a product belongs to Productos).
import { holdsScreen } from "./holdsScreen";
import type { FrameSetup, MenuSection } from "./types";

export const sectionOf = <T extends object>(
  { menu, screens }: Pick<FrameSetup<T>, "menu" | "screens">,
  screenId: string,
): MenuSection<T> | undefined => {
  const id = screens.find((screen) => screen.id === screenId)?.parent ?? screenId;
  return menu.find((section) => holdsScreen(section, id));
};
