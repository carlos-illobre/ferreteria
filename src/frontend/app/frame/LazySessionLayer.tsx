import type { ComponentType, JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import { frameAlerts } from "./frameAlerts";

// RF-US-10: the sign-in layer (with the login's code) is fetched only once a session expires, so it
// does not weigh on the first load.
export const LazySessionLayer = (): JSX.Element | null => {
  const [Layer, setLayer] = useState<ComponentType | null>(null);
  const isExpired = frameAlerts.isSessionExpired.value;
  useEffect(() => {
    if (isExpired && !Layer) void import("./SessionLayer").then((m) => setLayer(() => m.SessionLayer));
  }, [isExpired]);
  return Layer ? <Layer /> : null;
};
