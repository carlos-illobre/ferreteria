// RF-US-02 RF-US-29: the phone reads a computer's code also from inside the app («Más»), not only from Ingreso: who
// confirms a change is usually already in. Fetched when asked, so it does not weigh on the first load.
import type { ComponentType, JSX } from "preact";
import { useEffect, useState } from "preact/hooks";
import type { ComputerScanSheetProps } from "@features/login/components/ComputerScanSheet";
import { frameAlerts } from "./frameAlerts";

const close = (): void => void (frameAlerts.isScanningComputer.value = false);

// In already, it stays on its screen.
const stay = (): void => undefined;

export const LazyComputerScan = (): JSX.Element | null => {
  const [Sheet, setSheet] = useState<ComponentType<ComputerScanSheetProps> | null>(null);
  const isAsked = frameAlerts.isScanningComputer.value;
  useEffect(() => {
    if (isAsked && !Sheet)
      void import("@features/login/components/ComputerScanSheet").then((m) =>
        setSheet(() => m.ComputerScanSheet),
      );
  }, [isAsked]);
  return Sheet && isAsked ? <Sheet onClose={close} onIn={stay} /> : null;
};
