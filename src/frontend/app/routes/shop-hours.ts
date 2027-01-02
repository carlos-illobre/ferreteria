// CU-02 RF-CF-04: the address of before of the shop's hours, now a section of Parámetros: it takes there, opened.
import { h } from "preact";
import { Moved } from "../frame/Moved";
import type { ScreenRoute } from "./ScreenRoute";

export const route: ScreenRoute = {
  id: "shop-hours",
  path: "/shop-hours",
  title: "Horario del local",
  parent: "admin",
  Screen: () => h(Moved, { path: "/admin?section=hours" }),
};
