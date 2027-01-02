// CU-09 RF-VE-04: who the sale is for. Its window is out of the first load (ADR-0006).
import type { JSX } from "preact";
import { windowsApart } from "@domain/WindowsApart/windowsApart";
import { useSell } from "../useSell";

const CustomerWindow = windowsApart.of(
  () => import("./CustomerWindow"),
  (file) => file.CustomerWindow,
);

export const CustomerDialog = (): JSX.Element | null => {
  const { customerPick } = useSell();
  const pick = customerPick.value;
  return pick && <CustomerWindow pick={pick} onClose={() => (customerPick.value = null)} />;
};
