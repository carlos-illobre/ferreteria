// RF-US-07 RF-US-23: the first screen on entering: Vender, or else the first one the person may open in the menu's
// order. What anyone may open (Configuración) is no first screen: without any, null (the account without roles).
import { menuScreens } from "./menuScreens";
import { shownMenu } from "./shownMenu";

export const homeScreen = (): string | null =>
  shownMenu()
    .flatMap(menuScreens)
    .find(({ permissions }) => permissions.length > 0)?.id ?? null;
