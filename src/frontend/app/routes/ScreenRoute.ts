// What each file of app/routes says of its screen: its path, title, component and the list it is opened from.
import type { ComponentType } from "preact";

export interface ScreenRoute {
  id: string;
  path: string;
  title: string;
  Screen: ComponentType;
  // A screen opened from a list (a product, an order): it goes back to it, under its tab.
  parent?: string;
  // Without the frame and without a session: Ingreso and Privacidad (RF-US-13).
  isFrameless?: boolean;
}
