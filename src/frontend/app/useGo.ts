import { useNavigate } from "@lib/motion/useNavigate";
import type { Morph } from "@lib/motion/viewTransition";
import { screens } from "./screens";

// Navigates to a screen by id (menu sections go to their first tab), in a View Transition: the screen
// slides while the frame stays (DesktopFrame, PhoneFrame). A morph turns an element into one of the next.
export const useGo = (): ((screenId: string, morph?: Morph) => void) => {
  const navigate = useNavigate();
  return (screenId, morph) => {
    const screen = screens.find(({ id }) => id === screenId);
    if (screen) navigate(screen.path, morph);
  };
};
