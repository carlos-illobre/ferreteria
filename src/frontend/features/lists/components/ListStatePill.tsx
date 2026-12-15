// CU-04 RF-LP-04
import type { JSX } from "preact";
import { Pill, type IconName } from "@lib/ui/index";
import type { SupplierListState } from "@shared/lists/types";

type Look = [tone: "success" | "outline" | "urgent" | "error", icon: IconName, label: string];

const looks: Record<SupplierListState, Look> = {
  new: ["success", "circle-check", "Nueva"],
  current: ["outline", "check", "Vigente"],
  pending: ["urgent", "hourglass", "Esperando lector"],
  rejected: ["error", "circle-x", "Rechazada"],
};

export const ListStatePill = ({ state }: { state: SupplierListState }): JSX.Element => {
  const [tone, icon, label] = looks[state];
  return (
    <Pill tone={tone} icon={icon}>
      {label}
    </Pill>
  );
};
