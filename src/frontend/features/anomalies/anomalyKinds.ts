// CU-03
// How each kind shows: its name in the chip and the pill, its icon and its color.
import type { IconName } from "@modules/ui-kit/client/ui/index";
import type { AnomalyKind } from "@shared/anomalies/types";

export interface KindLook {
  label: string;
  icon: IconName;
  tile: "urgent" | "danger" | "muted";
  pill: "urgent" | "error" | "outline";
  // What the comment's example says, when the business one does not fit.
  hint?: string;
}

const hint = "Por ejemplo: qué se hizo, o por qué está bien";

const urgent = { tile: "urgent", pill: "urgent" } as const;

export const anomalyKinds: Record<AnomalyKind, KindLook> = {
  price: { label: "Precio", icon: "receipt-text", ...urgent },
  parser: { label: "Planilla", icon: "file-spreadsheet", tile: "danger", pill: "error" },
  count: { label: "Conteo", icon: "clipboard-check", ...urgent },
  provisional: { label: "Provisorio", icon: "package-plus", tile: "muted", pill: "outline" },
  cash: { label: "Caja", icon: "wallet", ...urgent },
  order: { label: "Pedido", icon: "truck", ...urgent },
  offline: {
    label: "Sin internet",
    icon: "wifi-off",
    ...urgent,
    hint: "Por ejemplo: la hizo antes de cambiarle el rol",
  },
  payroll: { label: "Sueldos", icon: "hand-coins", ...urgent, hint },
  // RF-AN-03 RF-AN-04: the kinds of other permissions: a suspicious request or a changed record, the backups, and the
  // app's unexpected errors.
  security: { label: "Seguridad", icon: "shield-x", tile: "danger", pill: "error", hint },
  backup: { label: "Copias", icon: "archive", ...urgent, hint },
  error: { label: "Errores", icon: "bug", tile: "danger", pill: "error", hint },
};
