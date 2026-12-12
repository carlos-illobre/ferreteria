/* Ferrebress — menú, usuario y pantallas hechas (compartido por computadora y celular) */
window.MOCK_APP = {
  name: "Ferrebress", mark: "F",
  user: { name: "Usuario de prueba", role: "usuario1@ejemplo.com", initials: "UP" },
  menu: [
    { id: "catalog", name: "Catálogo", icon: "search", key: "C" },
    { id: "sell", name: "Vender", icon: "shopping-cart", key: "V" },
    { id: "depot", name: "Inventario", icon: "warehouse", key: "N", tabs: [
      { id: "count", name: "Contar" }, { id: "receive", name: "Recibir mercadería" }, { id: "orders", name: "Pedidos", count: 3 }] },
    { id: "sales", name: "Ventas del día y caja", short: "Caja", icon: "wallet", key: "J" },
    { id: "lists", name: "Listas de precios", icon: "file-spreadsheet", key: "P" },
    /* Secundarias: en la computadora van dentro de «Más» */
    { id: "customers", name: "Clientes", icon: "users", key: "L", more: true },
    { id: "anomalies", name: "Anomalías", icon: "triangle-alert", key: "A", count: 4, more: true },
    { id: "expenses", name: "Facturas y gastos", icon: "receipt-text", key: "F", more: true },
    { id: "reports", name: "Reportes", icon: "chart-column", key: "R", more: true },
    { id: "admin", name: "Administración", icon: "sliders-horizontal", key: "M", more: true },
    { id: "settings", name: "Configuración", icon: "settings", key: "G", more: true },
    { id: "feedback", name: "Errores y mejoras", icon: "message-square-text", key: "B", more: true }
  ],
  ready: ["login", "catalog", "product", "sell", "sales", "count", "receive", "orders", "order",
          "customers", "customer", "lists", "expenses", "reports", "anomalies", "admin", "settings", "feedback"]
};
