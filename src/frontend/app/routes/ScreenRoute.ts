import type { ComponentType } from "preact";

export interface ScreenRoute {
  id: string;
  path: string;
  title: string;
  Screen: ComponentType;
  // A screen opened from a list (a product, an order): it goes back to it, under its tab.
  parent?: string;
  isFrameless?: boolean;
}
