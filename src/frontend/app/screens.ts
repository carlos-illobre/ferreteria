import type { ComponentType } from "preact";
import type { ScreenRoute } from "./routes/ScreenRoute";

export type { ScreenRoute };

// One file per screen of the mockup (docs/ux/maqueta) in ./routes, gathered here at build time:
// each construction task edits only its own file, so tasks merged one after another never collide
// (plan, «Trabajo en paralelo»). A file exports `route`; a screen not built yet uses NotReadyScreen.
const files = import.meta.glob<{ route: ScreenRoute }>("./routes/*.ts", { eager: true });

export const screens: ScreenRoute[] = Object.values(files)
  .map((file) => file.route)
  .filter(Boolean);

type Lazy = ComponentType & { preload?: () => Promise<unknown> };

// Screens loaded apart (ADR-0006) are fetched once the first one is up: moving to them is immediate.
export const preloadScreens = (): void => {
  for (const { Screen } of screens) void (Screen as Lazy).preload?.();
};
