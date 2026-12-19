// RF-US-29: the confirmation of a change of power (with Google's button) is fetched only when one is asked, so it
// does not weigh on the first load.
import type { ComponentType, JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { frameAlerts } from "./frameAlerts";

export const LazyConfirmLayer = (): JSX.Element | null => {
  const [Layer, setLayer] = useState<ComponentType | null>(null);
  const isAsked = Boolean(frameAlerts.powerConfirm.value);
  useEffect(() => {
    if (isAsked && !Layer) void import("./ConfirmLayer").then((m) => setLayer(() => m.ConfirmLayer));
  }, [isAsked]);
  return Layer ? <Layer /> : null;
};
