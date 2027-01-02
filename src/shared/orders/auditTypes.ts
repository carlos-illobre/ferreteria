// Types of action of Pedidos (RF-AU-05, RF-AU-20, ADR-0050 §1.1; CU-12, RF-CO-01, RF-CO-05, RF-CO-06, RF-LP-15): an
// order started, a product added, a draft put together, sent, its state changed or cancelled, and a new draft taken
// away. The order is named as the screens name it («P-0045»).
import type { AuditEntrySummary, AuditTypeDeclaration } from "@modules/audit/shared/types";
import { targetName } from "../catalog/targetName";

const group = "Pedidos";
const orderOf = (entry: AuditEntrySummary): string => targetName(entry, "order", "un pedido");

export const auditTypes: AuditTypeDeclaration[] = [
  {
    id: "orders.started",
    text: (entry) => `Empezó el pedido ${orderOf(entry)}`,
    group,
    icon: "clipboard-plus",
    tone: "plain",
  },
  {
    id: "orders.productAdded",
    text: (entry) => `Sumó un producto al pedido ${orderOf(entry)}`,
    group,
    icon: "package-plus",
    tone: "plain",
  },
  {
    id: "orders.draftSaved",
    text: (entry) => `Cambió el pedido ${orderOf(entry)}`,
    group,
    icon: "clipboard-list",
    tone: "plain",
  },
  {
    id: "orders.sent",
    text: (entry) => `Marcó como enviado el pedido ${orderOf(entry)}`,
    group,
    icon: "truck",
    tone: "plain",
  },
  {
    id: "orders.discountsCorrected",
    text: (entry) => `Corrigió los descuentos del pedido ${orderOf(entry)}`,
    group,
    icon: "percent",
    tone: "plain",
  },
  {
    id: "orders.statusChanged",
    text: (entry) => `Cambió el estado del pedido ${orderOf(entry)}`,
    group,
    icon: "circle-dot",
    tone: "plain",
  },
  {
    id: "orders.cancelled",
    text: (entry) => `Canceló el pedido ${orderOf(entry)}`,
    group,
    icon: "x",
    tone: "destructive",
  },
  {
    id: "orders.deleted",
    text: (entry) => `Borró el pedido recién empezado ${orderOf(entry)}`,
    group,
    icon: "delete",
    tone: "destructive",
  },
];
