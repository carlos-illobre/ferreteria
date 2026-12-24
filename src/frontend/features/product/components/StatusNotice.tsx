// CU-07 RF-LP-14 RF-CO-08
import type { JSX } from "preact";
import { useLocation } from "preact-iso";
import { Button, Notice } from "@modules/ui-kit/client/ui/index";
import type { ProductStatus } from "@shared/catalog/types";
import type { IconName } from "@modules/ui-kit/client/ui/index";
import { useProductRecord } from "../useProductRecord";
import styles from "./StatusNotice.module.css";

interface StatusLook {
  tone: "urgent" | "info" | "error";
  icon: IconName;
  text: (supplier: string) => string;
}

// What each state means, in one line.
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
// «Vincular»: a provisional one is linked to its product from its anomaly (RF-AN-02), in Anomalías.
export const StatusNotice = (): JSX.Element | null => {
  const { file } = useProductRecord();
  const { route } = useLocation();
  const look = looks[file.value.status];
  if (!look) return null;
  const action = file.value.status === "provisional" && (
    <Button variant="soft" size="sm" onClick={() => route(`${import.meta.env.BASE_URL}anomalies`)}>
      Vincular
    </Button>
  );
  return (
    <Notice tone={look.tone} icon={look.icon} action={action} class={styles.notice}>
      {look.text(file.value.product.supplier)}
    </Notice>
  );
};
