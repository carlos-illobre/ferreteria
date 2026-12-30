// The app menu (ADR-0009): the side menu of the computer and the bottom bar of the phone, with their badges. Each
// screen of the menu says what opens it (RF-US-22, permisos.md): any of its permissions, the ones its screen's request
// asks for (none: anyone who is in); a screen opened from a list takes its list's.
import { openAnomalyCount } from "@domain/Anomaly/openAnomalyCount";
import type { PermissionId } from "@modules/access/shared/types";
import { anomalySeers } from "@shared/anomalies/anomalySeers";
import type { MenuSection } from "@modules/ui-kit/client/frame/types";
import { administrationSection } from "./administrationSection";
import { costsSection } from "./costsSection";
import { menuCounts } from "./menuCounts";

// What opens an entry of the menu: a section without tabs, or a tab.
export interface MenuOpener {
  permissions: readonly PermissionId[];
}

// The app menu. Section ids without tabs are screen ids.
export const menu: MenuSection<MenuOpener>[] = [
  { id: "sell", name: "Vender", icon: "shopping-cart", key: "V", permissions: ["sell.charge"] },
  {
    id: "prices",
    name: "Listas de precios",
    short: "Listas",
    icon: "search",
    key: "L",
    tabs: [
      { id: "lists", name: "Planillas", permissions: ["lists.view"] },
      { id: "catalog", name: "Productos", permissions: ["products.view"] },
      { id: "price-history", name: "Historial", permissions: ["lists.import"] },
    ],
  },
  {
    id: "depot",
    name: "Mercadería",
    icon: "warehouse",
    key: "M",
    tabs: [
      { id: "count", name: "Inventario", permissions: ["count.save"] },
      { id: "receive", name: "Recepción", permissions: ["receive.save"] },
      {
        id: "orders",
        name: "Pedidos",
        permissions: ["orders.manage"],
        // Read while rendering, so the badge follows the count; none when no order waits.
        get count(): number | undefined {
          return menuCounts.awaitingOrders || undefined;
        },
      },
      { id: "invoices", name: "Facturas", permissions: ["invoices.manage"] },
    ],
  },
  {
    id: "sales",
    name: "Ventas del día y caja",
    short: "Caja",
    icon: "wallet",
    key: "J",
    permissions: ["sales.view"],
  },
  {
    id: "customers",
    name: "Clientes",
    icon: "users",
    key: "C",
    isMore: true,
    permissions: ["customers.view"],
  },
  costsSection,
  {
    id: "reports",
    name: "Reportes",
    icon: "chart-column",
    key: "R",
    isMore: true,
    permissions: ["reports.view"],
  },
  {
    id: "anomalies",
    name: "Anomalías",
    icon: "triangle-alert",
    key: "A",
    isMore: true,
    // RF-AN-04: any permission that sees some kind, the SuperAdministrador's included.
    permissions: anomalySeers,
    // Read while rendering, so the badge follows the signal; none when there are no open ones.
    get count(): number | undefined {
      return openAnomalyCount.value || undefined;
    },
  },
  {
    id: "processes",
    name: "Procesos",
    icon: "workflow",
    key: "P",
    isMore: true,
    // CU-22 RF-PN-01: the list and a diagram ask for «Ver procesos».
    permissions: ["processes.view"],
  },
  {
    id: "feedback",
    name: "Sugerencias",
    icon: "message-square-text",
    key: "S",
    isMore: true,
    permissions: ["feedback.manage"],
  },
  administrationSection,
  { id: "settings", name: "Configuración", icon: "settings", key: "G", isMore: true, permissions: [] },
];
