// CU-01: the route of Ingreso.
import { lazy } from "preact-iso";
import type { ScreenRoute } from "./ScreenRoute";

const LoginScreen = lazy(() => import("@features/login/LoginScreen").then((m) => m.LoginScreen));

export const route: ScreenRoute = {
  id: "login",
  path: "/login",
  title: "Ingreso",
  Screen: LoginScreen,
  isFrameless: true,
};
