// CU-09: the route of Vender.
import { SellScreen } from "@features/sell/SellScreen";
import type { ScreenRoute } from "./ScreenRoute";

export const route: ScreenRoute = { id: "sell", path: "/sell", title: "Vender", Screen: SellScreen };
