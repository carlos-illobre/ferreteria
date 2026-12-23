// CU-12 RF-CO-06: how each state of an order looks: its tone, icon and label.
import type { IconName } from "@modules/ui-kit/client/ui/index";
import type { OrderStatus } from "@shared/orders/types";

export interface StatusLook {
  tone: "neutral" | "brand" | "urgent" | "success" | "outline" | "error";
  icon: IconName;
  label: string;
}

// RF-CO-06: how each state is shown.
const looks: Record<OrderStatus, StatusLook> = {
  draft: { tone: "neutral", icon: "pen-line", label: "Borrador" },
  sent: { tone: "brand", icon: "truck", label: "Enviado" },
  partial: { tone: "urgent", icon: "package-minus", label: "Recibido parcial" },
  received: { tone: "success", icon: "package-check", label: "Recibido" },
  cancelled: { tone: "outline", icon: "circle-x", label: "Cancelado" },
};

export const lateLook: StatusLook = { tone: "error", icon: "clock-alert", label: "Atrasado" };

export const statusLook = (status: OrderStatus): StatusLook => looks[status];

// Sent and not all of it arrived yet: it can be received or cancelled.
export const isAwaited = (status: OrderStatus): boolean => status === "sent" || status === "partial";
