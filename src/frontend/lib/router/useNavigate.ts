// Goes to a path of the app («/product/p3»); the new screen plays its own entrance (DesktopFrame, PhoneFrame).
import { useLocation } from "preact-iso";

// Routes live under the folder GitHub Pages serves the build from (ADR-0011).
const base = import.meta.env.BASE_URL.replace(/\/$/, "");

export const useNavigate = (): ((path: string) => void) => {
  const { route } = useLocation();
  return (path) => route(base + path);
};
