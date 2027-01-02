// RF-US-07 RF-US-23: the first screen on entering: Vender; for who doesn't sell but may see how the business is doing,
// Reportes; or else the first one the person may open in the menu's order. What anyone may open (Configuración, their own
// Sugerencias) is no first screen: without any, null (the account without roles).
import { canDo } from "@domain/Access/canDo";
import { menuScreens } from "./menuScreens";
import { shownMenu } from "./shownMenu";

// What each comes for, whatever its place in the menu.
const first = ["sell", "reports"];

export const homeScreen = (): string | null => {
  const open = shownMenu()
    .flatMap(menuScreens)
    .filter(({ permissions }) => permissions.length > 0 && canDo(...permissions))
    .map(({ id }) => id);
  return first.find((id) => open.includes(id)) ?? open[0] ?? null;
};
