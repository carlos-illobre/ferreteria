// RF-US-06: connecting the phone from «Escanear» (with the login's code) is fetched only once asked, so it does not weigh
// on the first load.
import type { ComponentType, JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import type { ConnectPhoneProps } from "@domain/LinkedPhone/phoneConnect";

export const LazyConnectPhone = (props: ConnectPhoneProps): JSX.Element | null => {
  const [View, setView] = useState<ComponentType<ConnectPhoneProps> | null>(null);
  useEffect(() => void import("./ConnectPhone").then((m) => setView(() => m.ConnectPhone)), []);
  return View ? <View {...props} /> : null;
};
