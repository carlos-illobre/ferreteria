// The app menu (ADR-0009): the side menu of the computer and the bottom bar of the phone, with their badges. Each
// screen of the menu says what opens it (RF-US-22, permisos.md): any of its permissions, the ones its screen's request
// asks for (none: anyone who is in); a screen opened from a list takes its list's.
import type { PermissionId } from "@modules/access/shared/types";
import type { MenuSection } from "@modules/ui-kit/client/frame/types";
import { administrationSection } from "./administrationSection";
import { unansweredSheets } from "@domain/Lists/unansweredSheets";
import { hrSection } from "./hrSection";
import { menuCounts } from "./menuCounts";

// What opens an entry of the menu: a section without tabs, or a tab.
export interface MenuOpener {
  permissions: readonly PermissionId[];
  // RF-EM-07: without them it opens all the same, with only what is the person's own; it is no first screen for them.
  isForAnyone?: true;
}

// The app menu. Section ids without tabs are screen ids.
export const menu: MenuSection<MenuOpener>[] = [
  {
    id: "prices",
    name: "Listas de precios",
    short: "Listas",
    icon: "search",
    key: "L",
    // RF-LP-21: the sheets with something to answer.
    get count(): number | undefined {
      return unansweredSheets.value || undefined;
    },
    tabs: [
      { id: "catalog", name: "Productos", permissions: ["products.view"] },
      {
        ...{ id: "lists", name: "Planillas", permissions: ["lists.view"] },
        get count(): number | undefined {
          return unansweredSheets.value || undefined;
        },
      },
      { id: "price-history", name: "Historial", permissions: ["lists.import"] },
    ],
  },
  { id: "sell", name: "Vender", icon: "shopping-cart", key: "V", permissions: ["sell.charge"] },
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
  {
    // CU-15: what the shop pays every month, the salaries already paid among it.
    id: "expenses",
    name: "Costos",
    icon: "calendar-clock",
    key: "F",
    isMore: true,
    permissions: ["expenses.manage"],
  },
  hrSection,
  {
    id: "reports",
    name: "Reportes",
    icon: "chart-column",
    key: "R",
    isMore: true,
    permissions: ["reports.view"],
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
    isForAnyone: true,
  },
  administrationSection,
  { id: "settings", name: "Configuración", icon: "settings", key: "G", isMore: true, permissions: [] },
];
