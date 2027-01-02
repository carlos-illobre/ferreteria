// RF-US-29: the confirmation of a change of power (with the computer's code) is fetched only when one is asked, so it
// does not weigh on the first load.
import type { JSX } from "preact";
import { useApart } from "@lib/apart/useApart";
import { frameAlerts } from "./frameAlerts";

const load = () => import("./ConfirmLayer").then((m) => m.ConfirmLayer);

export const LazyConfirmLayer = (): JSX.Element | null => {
  const Layer = useApart(load, frameAlerts.isConfirmAsked.value);
  return Layer && <Layer />;
};
