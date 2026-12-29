// RF-US-07 RF-US-23: the first screen of whoever is in, when the address they came by is not one of theirs.
import { useViewport } from "@modules/ui-kit/client/ui/useViewport/useViewport";
import { canDo } from "@domain/Access/canDo";
import { isSessionSimulated } from "@features/login/api";
import { findScreen } from "./findScreen";
import { homeScreen } from "./homeScreen";
import { routePath } from "./routePath";
import { screens } from "./screens";

// RF-US-07: the computer's Ingreso with a session goes on to the first screen, replacing the address. Not back from
// Google (?google=), which goes in by itself; not on the phone, whose Ingreso is where a signed-in phone reads the
// computer's code (RF-US-02); not with sample data, always signed in, or Ingreso could not be seen.
const goesOn = (): boolean =>
  findScreen(location.pathname)?.id === "login" &&
  !new URLSearchParams(location.search).has("google") &&
  !useViewport().isPhone.value &&
  !isSessionSimulated;

// RF-US-07 RF-US-23: entering at Vender without «Vender» goes on to the first screen the person may open; without
// any, Vender's place shows «Todavía no tenés permisos.» (app/lackingOf.ts).
const entersElsewhere = (): boolean => findScreen(location.pathname)?.id === "sell" && !canDo("sell.charge");

export const goHome = (): void => {
  if (!goesOn() && !entersElsewhere()) return;
  const home = screens.find(({ id }) => id === (homeScreen() ?? "sell"));
  if (!home || findScreen(location.pathname) === home) return;
  history.replaceState(null, "", routePath(home.path));
  // The router follows the address on popstate (preact-iso): the screen opens without loading the page again.
  dispatchEvent(new PopStateEvent("popstate"));
};
