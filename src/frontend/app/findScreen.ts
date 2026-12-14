import { routePath } from "./routePath";
import { screens, type ScreenRoute } from "./screens";

const pattern = (path: string): RegExp => new RegExp(`^${routePath(path).replace(/:\w+/g, "[^/]+")}/?$`);

// The screen of a URL path (the router renders it; the frame needs its id and title).
export const findScreen = (path: string): ScreenRoute | undefined =>
  screens.find((screen) => pattern(screen.path).test(path));
