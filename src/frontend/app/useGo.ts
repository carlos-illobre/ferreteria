import { useNavigate } from "@lib/router/useNavigate";
import { screens } from "./screens";

// Navigates to a screen by id (menu sections go to their first tab).
export const useGo = (): ((screenId: string) => void) => {
  const navigate = useNavigate();
  return (screenId) => {
    const screen = screens.find(({ id }) => id === screenId);
    if (screen) navigate(screen.path);
  };
};
