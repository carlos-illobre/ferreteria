import { useLocation } from "preact-iso";
import { viewTransition } from "@lib/motion/viewTransition";
import { routePath } from "./routePath";
import { screens } from "./screens";

// Navigates to a screen by id (menu sections go to their first tab), in a View Transition: the screen
// slides while the frame stays (DesktopFrame, PhoneFrame).
export const useGo = (): ((screenId: string) => void) => {
  const { route } = useLocation();
  return (screenId) => {
    const screen = screens.find(({ id }) => id === screenId);
    if (screen) viewTransition(() => route(routePath(screen.path)), { types: ["nav"] });
  };
};
