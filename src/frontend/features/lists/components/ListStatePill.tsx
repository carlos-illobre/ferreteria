// CU-04 RF-LP-04
import type { JSX } from "preact";
import { Icon, Pill } from "@lib/ui/index";
import type { SupplierListState } from "@shared/lists/types";
import { ListsIcon } from "./ListsIcon";

type Look = [tone: "success" | "outline" | "urgent" | "error", icon: JSX.Element, label: string];

const looks: Record<SupplierListState, Look> = {
  new: ["success", <Icon name="circle-check" size="s" />, "Nueva"],
  current: ["outline", <Icon name="check" size="s" />, "Vigente"],
  pending: ["urgent", <ListsIcon name="hourglass" />, "Esperando lector"],
  rejected: ["error", <Icon name="circle-x" size="s" />, "Rechazada"],
};

export const ListStatePill = ({ state }: { state: SupplierListState }): JSX.Element => {
  const [tone, icon, label] = looks[state];
  return (
    <Pill tone={tone}>
      {icon}
      {label}
    </Pill>
  );
};
