/* Ferrebress — menú, usuario y pantallas hechas (compartido por computadora y celular) */
window.MOCK_APP = {
  name: "Ferrebress", mark: "F",
  user: { name: "Usuario de prueba", role: "usuario1@ejemplo.com", initials: "UP" },
  menu: [
    /* Vender va primero: es lo más importante */
    { id: "sell", name: "Vender", icon: "shopping-cart", key: "V" },
    /* Importar lista y Buscar en lista, juntas: las dos son la lista de los proveedores */
    { id: "prices", name: "Listas de precios", short: "Listas", icon: "search", key: "C", tabs: [
      { id: "lists", name: "Importar lista", icon: "upload" }, { id: "catalog", name: "Buscar en lista", icon: "search" },
      { id: "price-history", name: "Historial", icon: "history" }] },
    { id: "depot", name: "Mercadería", icon: "warehouse", key: "N", tabs: [
      { id: "count", name: "Inventario", icon: "clipboard-check" }, { id: "receive", name: "Recibir mercadería", icon: "truck" }, { id: "orders", name: "Pedidos", icon: "clipboard-list", count: 3 }] },
    { id: "sales", name: "Ventas del día y caja", short: "Caja", icon: "wallet", key: "J" },
    /* Secundarias: en la computadora van dentro de «Más» */
    { id: "customers", name: "Clientes", icon: "users", key: "L", more: true },
    { id: "anomalies", name: "Anomalías", icon: "triangle-alert", key: "A", count: 4, more: true },
    { id: "expenses", name: "Facturas y gastos", icon: "receipt-text", key: "F", more: true },
    { id: "reports", name: "Reportes", icon: "chart-column", key: "R", more: true },
    { id: "admin", name: "Administración", icon: "sliders-horizontal", key: "M", more: true },
    { id: "settings", name: "Configuración", icon: "settings", key: "G", more: true },
    { id: "feedback", name: "Sugerencias", icon: "message-square-text", key: "B", more: true }
  ],
  ready: ["login", "catalog", "product", "sell", "sales", "count", "receive", "orders", "order",
          "customers", "customer", "lists", "price-history", "expenses", "reports", "anomalies", "admin", "settings", "feedback"]
};
