// RF-US-10: the sign-in layer (with the login's code) is fetched only once a session expires, so it
// does not weigh on the first load.
import type { JSX } from "preact";
import { useApart } from "@lib/apart/useApart";
import { frameAlerts } from "./frameAlerts";

const load = () => import("./SessionLayer").then((m) => m.SessionLayer);

export const LazySessionLayer = (): JSX.Element | null => {
  const Layer = useApart(load, frameAlerts.isSessionExpired.value);
  return Layer && <Layer />;
};
