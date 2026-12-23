// CU-03
// How each kind shows: its name in the chip and the pill, its icon and its color.
import type { IconName } from "@modules/ui-kit/client/ui/index";
import type { AnomalyKind } from "@shared/anomalies/types";

export interface KindLook {
  label: string;
  icon: IconName;
  tile: "urgent" | "danger" | "muted";
  pill: "urgent" | "error" | "outline";
}

const urgent = { tile: "urgent", pill: "urgent" } as const;

export const anomalyKinds: Record<AnomalyKind, KindLook> = {
  price: { label: "Precio", icon: "receipt-text", ...urgent },
  parser: { label: "Planilla", icon: "file-spreadsheet", tile: "danger", pill: "error" },
  count: { label: "Conteo", icon: "clipboard-check", ...urgent },
  provisional: { label: "Provisorio", icon: "package-plus", tile: "muted", pill: "outline" },
  cash: { label: "Caja", icon: "wallet", ...urgent },
  order: { label: "Pedido", icon: "truck", ...urgent },
  // RF-GE-10: the photos for the AI test, to check.
  photos: { label: "Fotos", icon: "camera", tile: "muted", pill: "outline" },
};
