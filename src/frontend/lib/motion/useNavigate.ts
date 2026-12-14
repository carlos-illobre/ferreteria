import { useLocation } from "preact-iso";
import { viewTransition, type Morph } from "./viewTransition";

// Routes live under the folder GitHub Pages serves the build from (ADR-0011).
const base = import.meta.env.BASE_URL.replace(/\/$/, "");

// Goes to a path of the app («/product/p3») in the «nav» View Transition: the screen slides while the
// frame stays. With a morph, an element of this screen turns into one of the next (a name into the title).
export const useNavigate = (): ((path: string, morph?: Morph) => void) => {
  const { route } = useLocation();
  return (path, morph) =>
    viewTransition(() => route(base + path), morph ? { types: ["nav"], morph } : { types: ["nav"] });
};
