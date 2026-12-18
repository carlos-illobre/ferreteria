// RF-US-07, CU-01: the site's address (/), the home page Google shows. It draws nothing and, once the session is
// known, goes to Vender or to Ingreso, so no screen flashes on the way.
import type { ScreenRoute } from "./ScreenRoute";
import { HomeScreen } from "../HomeScreen";

export const route: ScreenRoute = {
  id: "home",
  path: "/",
  title: "Ferrebress",
  Screen: HomeScreen,
  isFrameless: true,
};
