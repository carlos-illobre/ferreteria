// Navigates to a screen by its id; an unknown one goes nowhere.
import type { FrameScreen } from "./types";

export const goToScreen =
  (screens: FrameScreen[], navigate: (path: string) => void): ((screenId: string) => void) =>
  (screenId) => {
    const screen = screens.find(({ id }) => id === screenId);
    if (screen) navigate(screen.path);
  };
