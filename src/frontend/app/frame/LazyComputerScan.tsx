// RF-US-02 RF-US-29: the phone reads a computer's code also from inside the app («Más»), not only from Ingreso: who
// confirms a change is usually already in. Fetched when asked, so it does not weigh on the first load.
import type { JSX } from "preact";
import { useApart } from "@lib/apart/useApart";
import { frameAlerts } from "./frameAlerts";

const load = () => import("@features/login/components/ComputerScanSheet").then((m) => m.ComputerScanSheet);

const close = (): void => void (frameAlerts.isScanningComputer.value = false);

// In already, it stays on its screen.
const stay = (): void => undefined;

export const LazyComputerScan = (): JSX.Element | null => {
  const isAsked = frameAlerts.isScanningComputer.value;
  const Sheet = useApart(load, isAsked);
  return Sheet && isAsked ? <Sheet onClose={close} onIn={stay} /> : null;
};
