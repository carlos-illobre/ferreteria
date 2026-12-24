// The app menu (ADR-0009): the side menu of the computer and the bottom bar of the phone, with their badges. Each
// screen of the menu says what opens it (RF-US-22, permisos.md): any of its permissions, the ones its screen's request
// asks for (none: anyone who is in); a screen opened from a list takes its list's.
import { openAnomalyCount } from "@domain/Anomaly/openAnomalyCount";
import type { PermissionId } from "@modules/access/shared/types";
import { permissions as adminPermissions } from "@shared/admin/permissions";
import { anomalySeers } from "@shared/anomalies/anomalyCatalog";
import { permissions as rolesPermissions } from "@shared/roles/permissions";
import { menuCounts } from "./menuCounts";
import type { MenuSectionLook } from "./menuSectionLook";

export interface MenuTab {
  id: string;
  name: string;
  count?: number | undefined;
  permissions: readonly PermissionId[];
}

// A section with tabs opens what its tabs open; one without tabs is a screen, with its own permissions.
export type MenuSection = MenuSectionLook &
  ({ tabs: MenuTab[]; permissions?: never } | { tabs?: never; permissions: readonly PermissionId[] });

// Administración and Roles: any permission of theirs (the SuperAdministrador's included).
const idsOf = (declared: readonly { id: PermissionId }[]): PermissionId[] => declared.map(({ id }) => id);

// The app menu. Section ids without tabs are screen ids.
export const menu: MenuSection[] = [
  { id: "sell", name: "Vender", icon: "shopping-cart", key: "V", permissions: ["sell.charge"] },
  {
    id: "prices",
    name: "Listas de precios",
    short: "Listas",
    icon: "search",
    key: "C",
    tabs: [
      { id: "lists", name: "Planillas", permissions: ["lists.import"] },
      { id: "catalog", name: "Productos", permissions: ["products.view"] },
      { id: "price-history", name: "Historial", permissions: ["lists.import"] },
    ],
  },
  {
    id: "depot",
    name: "Mercadería",
    icon: "warehouse",
    key: "N",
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
    key: "L",
    isMore: true,
    permissions: ["customers.view"],
  },
  {
    id: "expenses",
    name: "Costos fijos",
    icon: "calendar-clock",
    key: "F",
    isMore: true,
    permissions: ["expenses.manage"],
  },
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
    id: "admin",
    name: "Administración",
    icon: "sliders-horizontal",
    key: "M",
    isMore: true,
    permissions: idsOf(adminPermissions),
  },
  {
    id: "roles",
    name: "Roles",
    icon: "key-round",
    key: "O",
    isMore: true,
    permissions: idsOf(rolesPermissions),
  },
  {
    id: "audit",
    name: "Actividad",
    icon: "scroll-text",
    key: "Y",
    isMore: true,
    permissions: ["audit.manage"],
  },
  // CU-22 RF-PN-01: the list and a diagram ask for «Ver procesos».
  {
    id: "processes",
    name: "Procesos",
    icon: "workflow",
    key: "P",
    isMore: true,
    permissions: ["processes.view"],
  },
  {
    id: "secrets",
    name: "Claves de servicios",
    short: "Claves",
    icon: "lock",
    key: "K",
    isMore: true,
    permissions: ["secrets.manage"],
  },
  { id: "settings", name: "Configuración", icon: "settings", key: "G", isMore: true, permissions: [] },
  {
    id: "feedback",
    name: "Sugerencias",
    icon: "message-square-text",
    key: "B",
    isMore: true,
    permissions: ["feedback.manage"],
  },
];
