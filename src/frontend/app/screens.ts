// Every screen of the app: one file per screen in ./routes (it exports `route`), gathered at build time, so a
// change to one screen touches only its own file.
import type { ComponentType } from "preact";
import type { ScreenRoute } from "./routes/ScreenRoute";

export type { ScreenRoute };

const files = import.meta.glob<{ route: ScreenRoute }>("./routes/*.ts", { eager: true });

export const screens: ScreenRoute[] = Object.values(files)
  .map((file) => file.route)
  .filter(Boolean);

type Lazy = ComponentType & { preload?: () => Promise<unknown> };

// Screens loaded apart (ADR-0006) are fetched once the first one is up: moving to them is immediate.
export const preloadScreens = (): void => {
  for (const { Screen } of screens) void (Screen as Lazy).preload?.();
};
