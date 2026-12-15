import type { ComponentType } from "preact";
import { lazy } from "preact-iso";
import { SellScreen } from "@features/sell/SellScreen";
import { SettingsScreen } from "@features/settings/SettingsScreen";
import { NotReadyScreen } from "./NotReadyScreen";

export interface ScreenRoute {
  id: string;
  path: string;
  title: string;
  Screen: ComponentType;
  // A screen opened from a list (a product, an order): it goes back to it, under its tab.
  parent?: string;
  isFrameless?: boolean;
}

// Loaded apart, so the first load stays small (ADR-0006); fetched once the first screen is up.
const CatalogScreen = lazy(() => import("@features/catalog/CatalogScreen").then((m) => m.CatalogScreen));
const ProductScreen = lazy(() => import("@features/product/ProductScreen").then((m) => m.ProductScreen));
const ReportsScreen = lazy(() => import("@features/reports/ReportsScreen").then((m) => m.ReportsScreen));
const LoginScreen = lazy(() => import("@features/login/LoginScreen").then((m) => m.LoginScreen));
const AnomaliesScreen = lazy(() =>
  import("@features/anomalies/AnomaliesScreen").then((m) => m.AnomaliesScreen),
);
const AdminScreen = lazy(() => import("@features/admin/AdminScreen").then((m) => m.AdminScreen));
const FeedbackScreen = lazy(() => import("@features/feedback/FeedbackScreen").then((m) => m.FeedbackScreen));
const CustomersScreen = lazy(() =>
  import("@features/customers/CustomersScreen").then((m) => m.CustomersScreen),
);
const CustomerScreen = lazy(() => import("@features/customers/CustomerScreen").then((m) => m.CustomerScreen));
export const preloadScreens = (): void => {
  void CatalogScreen.preload();
  void ProductScreen.preload();
  void ReportsScreen.preload();
  void LoginScreen.preload();
  void AnomaliesScreen.preload();
  void AdminScreen.preload();
  void FeedbackScreen.preload();
  void CustomersScreen.preload();
  void CustomerScreen.preload();
};

// One line per screen of the mockup (docs/ux/maqueta). Each construction task swaps only its own
// line, so tasks running in parallel do not collide here (plan, «Trabajo en paralelo»).
export const screens: ScreenRoute[] = [
  { id: "login", path: "/login", title: "Ingreso", Screen: LoginScreen, isFrameless: true },
  { id: "sell", path: "/sell", title: "Vender", Screen: SellScreen },
  { id: "lists", path: "/lists", title: "Planillas", Screen: NotReadyScreen },
  { id: "catalog", path: "/catalog", title: "Productos", Screen: CatalogScreen },
  { id: "product", path: "/product/:id", title: "Producto", Screen: ProductScreen, parent: "catalog" },
  { id: "price-history", path: "/price-history", title: "Historial de precios", Screen: NotReadyScreen },
  { id: "count", path: "/count", title: "Inventario", Screen: NotReadyScreen },
  { id: "receive", path: "/receive", title: "Recepción", Screen: NotReadyScreen },
  { id: "orders", path: "/orders", title: "Pedidos", Screen: NotReadyScreen },
  { id: "order", path: "/order/:id", title: "Pedido", Screen: NotReadyScreen },
  { id: "invoices", path: "/invoices", title: "Facturas", Screen: NotReadyScreen },
  { id: "sales", path: "/sales", title: "Ventas del día y caja", Screen: NotReadyScreen },
  { id: "customers", path: "/customers", title: "Clientes", Screen: CustomersScreen },
  { id: "customer", path: "/customer/:id", title: "Cliente", Screen: CustomerScreen, parent: "customers" },
  { id: "expenses", path: "/expenses", title: "Costos fijos", Screen: NotReadyScreen },
  { id: "reports", path: "/reports", title: "Reportes", Screen: ReportsScreen },
  { id: "anomalies", path: "/anomalies", title: "Anomalías", Screen: AnomaliesScreen },
  { id: "admin", path: "/admin", title: "Administración", Screen: AdminScreen },
  { id: "settings", path: "/settings", title: "Configuración", Screen: SettingsScreen },
  { id: "feedback", path: "/feedback", title: "Sugerencias", Screen: FeedbackScreen },
];
