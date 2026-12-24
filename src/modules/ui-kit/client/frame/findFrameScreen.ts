// The screen of a URL path (the router renders it; the frame needs its id and title).
import type { FrameScreen } from "./types";

// Routes live under the folder the build is served from; a trailing slash is optional: the router reads the site's
// address under a base folder without it.
const pattern = (path: string): RegExp => {
  const route = import.meta.env.BASE_URL.replace(/\/$/, "") + path;
  return new RegExp(`^${route.replace(/\/$/, "").replace(/:\w+/g, "[^/]+")}/?$`);
};

export const findFrameScreen = <S extends FrameScreen>(screens: S[], path: string): S | undefined =>
  screens.find((screen) => pattern(screen.path).test(path));
