// RF-US-06: connecting the phone from «Escanear» (with the login's code) is fetched only once asked, so it does not weigh
// on the first load.
import type { JSX } from "preact";
import { useApart } from "@lib/apart/useApart";
import type { ConnectPhoneProps } from "@domain/LinkedPhone/phoneConnect";

const load = () => import("./ConnectPhone").then((m) => m.ConnectPhone);

export const LazyConnectPhone = (props: ConnectPhoneProps): JSX.Element | null => {
  const View = useApart(load);
  return View && <View {...props} />;
};
