// CU-04 RF-LP-02 RF-LP-04
import type { JSX } from "preact";
import { Pill, type IconName } from "@modules/ui-kit/client/ui/index";
import type { SupplierList } from "@shared/lists/types";
import { listStageOf, type ListStage } from "../listStage";

// «Sin lector» goes without an icon, to keep the column as narrow as the approved one.
type Look = [tone: "success" | "outline" | "urgent" | "error", icon: IconName | undefined, label: string];

// A file waiting for a parser says whether the new one was asked for and how it went (RF-LP-02).
const looks: Record<ListStage, Look> = {
  new: ["success", "circle-check", "Nueva"],
  current: ["outline", "check", "Vigente"],
  rejected: ["error", "circle-x", "Rechazada"],
  asking: ["urgent", undefined, "Falta contestar"],
  importing: ["outline", "hourglass", "Por importar"],
  processing: ["outline", "hourglass", "Procesando"],
  unasked: ["urgent", undefined, "Sin lector"],
  waiting: ["urgent", "hourglass", "Pedido"],
  notRecognized: ["error", undefined, "Sin lector"],
};

export const ListStatePill = ({ list }: { list: SupplierList }): JSX.Element => {
  const [tone, icon, label] = looks[listStageOf(list)];
  return (
    <Pill tone={tone} {...(icon ? { icon } : {})}>
      {label}
    </Pill>
  );
};
