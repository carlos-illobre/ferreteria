import { openAnomalyCount } from "@domain/Anomaly/openAnomalyCount";

export interface MenuTab {
  id: string;
  name: string;
  count?: number;
}

export interface MenuSection {
  id: string;
  name: string;
  short?: string;
  icon: string;
  key: string;
  tabs?: MenuTab[];
  count?: number | undefined;
  isMore?: boolean;
}

// The menu of the mockup (docs/ux/maqueta/app.js). Section ids without tabs are screen ids.
export const menu: MenuSection[] = [
  { id: "sell", name: "Vender", icon: "shopping-cart", key: "V" },
  {
    id: "prices",
    name: "Listas de precios",
    short: "Listas",
    icon: "search",
    key: "C",
    tabs: [
      { id: "lists", name: "Planillas" },
      { id: "catalog", name: "Productos" },
      { id: "price-history", name: "Historial" },
    ],
  },
  {
    id: "depot",
    name: "Mercadería",
    icon: "warehouse",
    key: "N",
    tabs: [
      { id: "count", name: "Inventario" },
      { id: "receive", name: "Recepción" },
      { id: "orders", name: "Pedidos", count: 3 },
      { id: "invoices", name: "Facturas" },
    ],
  },
  { id: "sales", name: "Ventas del día y caja", short: "Caja", icon: "wallet", key: "J" },
  { id: "customers", name: "Clientes", icon: "users", key: "L", isMore: true },
  { id: "expenses", name: "Costos fijos", icon: "calendar-clock", key: "F", isMore: true },
  { id: "reports", name: "Reportes", icon: "chart-column", key: "R", isMore: true },
  {
    id: "anomalies",
    name: "Anomalías",
    icon: "triangle-alert",
    key: "A",
    isMore: true,
    // Read while rendering, so the badge follows the signal; none when there are no open ones.
    get count(): number | undefined {
      return openAnomalyCount.value || undefined;
    },
  },
  { id: "admin", name: "Administración", icon: "sliders-horizontal", key: "M", isMore: true },
  { id: "settings", name: "Configuración", icon: "settings", key: "G", isMore: true },
  { id: "feedback", name: "Sugerencias", icon: "message-square-text", key: "B", isMore: true },
];
