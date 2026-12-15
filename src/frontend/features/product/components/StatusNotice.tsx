// CU-07 RF-LP-14 RF-CO-08
import type { JSX } from "preact";
import { Button, Notice } from "@lib/ui/index";
import type { ProductStatus } from "@shared/catalog/types";
import type { IconName } from "@lib/ui/index";
import { useProductRecord } from "../useProductRecord";
import styles from "./StatusNotice.module.css";

interface StatusLook {
  tone: "urgent" | "info" | "error";
  icon: IconName;
  text: (supplier: string) => string;
}

// What each state means, in one line (docs/ux/maqueta product.html stateNotice).
const looks: Partial<Record<ProductStatus, StatusLook>> = {
  discontinued: {
    tone: "urgent",
    icon: "ban",
    text: (supplier) =>
      `Discontinuado: ${supplier} lo sacó de su lista de hoy. Se puede vender lo que queda.`,
  },
  provisional: {
    tone: "info",
    icon: "package-plus",
    text: () =>
      "Provisorio: vino en un remito y todavía no está en ninguna lista. Vinculalo cuando aparezca.",
  },
  notForSale: {
    tone: "error",
    icon: "circle-slash",
    text: () =>
      "No vendible: tiene precio simbólico en la lista (exhibidor o muestrario) y no aparece al vender.",
  },
};

// RF-LP-14, RF-CO-08: a product discontinued, provisional or not for sale says so on top.
// «Vincular» (a provisional one with its line of a list) belongs to Planillas, not built yet.
export const StatusNotice = (): JSX.Element | null => {
  const { file } = useProductRecord();
  const look = looks[file.value.status];
  if (!look) return null;
  const action = file.value.status === "provisional" && (
    <Button variant="soft" size="sm">
      Vincular
    </Button>
  );
  return (
    <Notice tone={look.tone} icon={look.icon} action={action} class={styles.notice}>
      {look.text(file.value.product.supplier)}
    </Notice>
  );
};
