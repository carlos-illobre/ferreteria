// CU-01: the route of Ingreso, the site's address: the home page Google shows on its consent screen.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const LoginScreen = lazy(() => import("@features/login/LoginScreen").then((m) => m.LoginScreen));

export const route: ScreenRoute = {
  id: "login",
  path: "/",
  title: "Ingreso",
  Screen: LoginScreen,
  isFrameless: true,
};
