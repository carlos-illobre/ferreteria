import { useLocation } from "preact-iso";
import { routePath } from "./routePath";
import { screens } from "./screens";

// Navigates to a screen by id (menu sections go to their first tab).
export const useGo = (): ((screenId: string) => void) => {
  const { route } = useLocation();
  return (screenId) => {
    const screen = screens.find(({ id }) => id === screenId);
    if (screen) route(routePath(screen.path));
  };
};
