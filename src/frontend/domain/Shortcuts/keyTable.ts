// RF-TE-20, RF-TE-21, RF-TE-24 (CU-24 part B, ADR-0058 §3): every shortcut and its factory key, the only place they are
// written. PROVISIONAL until the owner tries them on the shop's laptop: what that test says changes only this file and
// docs/analisis/teclado.md, «Teclas de fábrica». Only data: what has no button gets its function where the shortcuts are
// turned on. The menu's letters are not here (app/menu.ts), nor the main button of a window, always Alt + P
// (data-shortcut="window.main").
import { type KeyPlace, keyPlace } from "./keyPlace";

export const keyTable: KeyPlace[] = [
  keyPlace("app", "Toda la aplicación", [
    { id: "app.menu", name: "Ir al menú", keys: "Alt+0" },
    { id: "app.more", name: "Otras cosas", keys: "Alt+." },
    { id: "app.tab1", name: "Primera pestaña", keys: "Alt+1", isHarmless: true },
    { id: "app.tab2", name: "Segunda pestaña", keys: "Alt+2", isHarmless: true },
    { id: "app.tab3", name: "Tercera pestaña", keys: "Alt+3", isHarmless: true },
    { id: "app.tab4", name: "Cuarta pestaña", keys: "Alt+4", isHarmless: true },
    { id: "app.tab5", name: "Quinta pestaña", keys: "Alt+5", isHarmless: true },
    { id: "app.tab6", name: "Sexta pestaña", keys: "Alt+6", isHarmless: true },
    { id: "app.undo", name: "Deshacer lo último", keys: "Alt+Z", isHarmless: true },
    { id: "app.amounts", name: "Ocultar o mostrar los importes", keys: "Alt+I" },
    { id: "app.signOut", name: "Salir de la aplicación", keys: null, isToButton: true },
  ]),
  keyPlace("sell", "Vender", [
    { id: "sell.find", name: "Buscar", keys: "Alt+B" },
    { id: "sell.scan", name: "Escanear", keys: "Alt+S" },
    { id: "sell.charge", name: "Cobrar", keys: "Alt+P" },
    { id: "sell.quantity", name: "Cantidad del renglón", keys: "Alt+N", isOfRow: true },
    { id: "sell.manualPrice", name: "Precio a mano", keys: "Alt+O", isOfRow: true },
    { id: "sell.remove", name: "Sacar el renglón", keys: "Alt+X", isOfRow: true, isInARow: true },
    { id: "sell.customer", name: "Cliente", keys: "Alt+C" },
    { id: "sell.payment", name: "Cómo paga", keys: "Alt+G" },
    { id: "sell.invoiceType", name: "Factura A o B", keys: null },
    { id: "sell.totalWhy", name: "Cómo sale el total", keys: null },
  ]),
  keyPlace("lists", "Planillas", [{ id: "lists.choose", name: "Elegir archivo", keys: "Alt+P" }]),
  keyPlace("catalog", "Productos", [
    { id: "catalog.sell", name: "Agregar a la venta", keys: "Alt+P", needs: ["sell.charge"] },
    { id: "catalog.find", name: "Buscar", keys: "Alt+B" },
    { id: "catalog.scan", name: "Escanear", keys: "Alt+S" },
    { id: "catalog.order", name: "Sumar al pedido", keys: "Alt+U", needs: ["orders.manage"] },
  ]),
  keyPlace("price-history", "Historial", [{ id: "price-history.find", name: "Buscar", keys: "Alt+B" }]),
  keyPlace("product", "Ficha del producto", [
    { id: "product.sell", name: "Agregar a la venta", keys: "Alt+P", needs: ["sell.charge"] },
    { id: "product.order", name: "Agregar a un pedido", keys: "Alt+U", needs: ["orders.manage"] },
    { id: "product.count", name: "Contar", keys: "Alt+N", needs: ["count.save"] },
    { id: "product.place", name: "Ubicación y mínimo", keys: "Alt+L", needs: ["products.edit"] },
    { id: "product.writeOff", name: "Dar de baja", keys: "Alt+X", needs: ["products.edit"] },
  ]),
  keyPlace("count", "Inventario", [
    { id: "count.save", name: "Guardar y seguir", keys: "Alt+P" },
    { id: "count.find", name: "Buscar", keys: "Alt+B" },
    { id: "count.scan", name: "Escanear", keys: "Alt+S" },
    { id: "count.place", name: "Ubicación y mínimo", keys: "Alt+L", needs: ["products.edit"] },
    { id: "count.writeOff", name: "Dar de baja", keys: "Alt+X", needs: ["products.edit"] },
  ]),
  keyPlace("receive", "Recepción", [
    { id: "receive.main", name: "Sacar la foto o confirmar", keys: "Alt+P" },
    { id: "receive.upload", name: "Subir un archivo", keys: "Alt+A" },
  ]),
  keyPlace("orders", "Pedidos", [
    { id: "orders.new", name: "Hacer un pedido", keys: "Alt+P" },
    { id: "orders.view", name: "Ver como lista o tablero", keys: "Alt+T" },
    { id: "orders.cancel", name: "Cancelar el pedido", keys: "Alt+X", isOfRow: true },
  ]),
  keyPlace("order", "Pedido", [
    { id: "order.main", name: "Marcar como enviado o recibir", keys: "Alt+P" },
    { id: "order.find", name: "Buscar", keys: "Alt+B" },
    { id: "order.scan", name: "Escanear", keys: "Alt+S" },
    { id: "order.quantity", name: "Cantidad del renglón", keys: "Alt+N", isOfRow: true },
    { id: "order.addSuggested", name: "Sumar todos los sugeridos", keys: "Alt+U" },
    { id: "order.remove", name: "Sacar el renglón", keys: "Alt+X", isOfRow: true, isInARow: true },
  ]),
  keyPlace("invoices", "Facturas", [
    { id: "invoices.photo", name: "Fotografiar una factura", keys: "Alt+P" },
    { id: "invoices.pay", name: "Marcar pagada", keys: "Alt+G", isOfRow: true },
    { id: "invoices.view", name: "Ver como lista o tablero", keys: "Alt+T" },
  ]),
  keyPlace("sales", "Ventas del día y caja", [
    { id: "sales.cash", name: "Abrir o cerrar la caja", keys: "Alt+P", needs: ["cash.manage"] },
    { id: "sales.paper", name: "Cargar ventas en papel", keys: "Alt+V", needs: ["sales.paper"] },
    { id: "sales.otherDay", name: "Ver otro día", keys: "Alt+O" },
    // In the window of a sale.
    { id: "sales.void", name: "Anular la venta", keys: "Alt+X", needs: ["sales.void"] },
    { id: "sales.return", name: "Devolver productos", keys: "Alt+U", needs: ["sales.void"] },
  ]),
  keyPlace("customers", "Clientes", [
    { id: "customers.add", name: "Agregar un cliente", keys: "Alt+P", needs: ["customers.edit"] },
    { id: "customers.find", name: "Buscar", keys: "Alt+B" },
  ]),
  keyPlace("customer", "Cliente", [
    { id: "customer.charge", name: "Cobrar", keys: "Alt+P", needs: ["customers.charge"] },
    { id: "customer.sell", name: "Venderle algo", keys: "Alt+V", needs: ["sell.charge"] },
    { id: "customer.edit", name: "Editar los datos", keys: "Alt+R", needs: ["customers.edit"] },
    { id: "customer.block", name: "Bloquear", keys: "Alt+X", needs: ["customers.edit"] },
  ]),
  keyPlace("expenses", "Costos fijos", [
    { id: "expenses.add", name: "Anotar un costo fijo", keys: "Alt+P" },
    { id: "expenses.view", name: "Ver como lista o tablero", keys: "Alt+T" },
  ]),
  keyPlace("payslip", "Recibo de sueldo", [
    { id: "payslip.fullScreen", name: "Ver la hoja en pantalla completa", keys: "Alt+T", isHarmless: true },
  ]),
  keyPlace("anomalies", "Anomalías", [
    // Asking for a new reader only gets the cursor: its button has data-shortcut-ask.
    { id: "anomalies.solve", name: "La solución propuesta", keys: "Alt+P" },
  ]),
  keyPlace("admin", "Parámetros", [
    { id: "admin.save", name: "Guardar cambios", keys: "Alt+P", needs: ["params.edit"] },
    {
      ...{ id: "admin.discard", name: "Descartar los cambios", keys: "Alt+X" },
      ...{ isToButton: true, needs: ["params.edit"] },
    },
    {
      id: "admin.discardBackup",
      name: "Descartar los cambios de las copias de seguridad",
      keys: null,
      isToButton: true,
      needs: ["backups.manage"],
    },
  ]),
  keyPlace("shop-hours", "Horario del local", [
    { id: "shop-hours.save", name: "Guardar cambios", keys: "Alt+P" },
    { id: "shop-hours.discard", name: "Descartar los cambios", keys: "Alt+X", isToButton: true },
  ]),
  keyPlace("roles", "Roles", [
    {
      id: "roles.save",
      name: "Guardar cambios",
      keys: "Alt+P",
      isToButton: true,
      needs: ["roles.manage", "fixed.editAdmin"],
    },
    { id: "roles.new", name: "Nuevo rol", keys: "Alt+N", needs: ["roles.manage"] },
    { id: "roles.delete", name: "Borrar el rol", keys: "Alt+X", needs: ["roles.manage"] },
    {
      id: "roles.discard",
      name: "Descartar los cambios",
      keys: null,
      isToButton: true,
      needs: ["roles.manage", "fixed.editAdmin"],
    },
  ]),
  keyPlace("processes", "Procesos", [
    { id: "processes.main", name: "Editar o guardar", keys: "Alt+P", needs: ["processes.edit"] },
    { id: "processes.new", name: "Nuevo diagrama", keys: "Alt+N", needs: ["processes.edit"] },
    { id: "processes.delete", name: "Borrar el diagrama", keys: "Alt+X", needs: ["processes.delete"] },
    {
      id: "processes.seeOutcome",
      name: "Ver cómo quedó",
      keys: null,
      isToButton: true,
      needs: ["processes.edit"],
    },
  ]),
  keyPlace("feedback", "Sugerencias", [
    { id: "feedback.done", name: "Marcar hecho", keys: "Alt+P" },
    { id: "feedback.discard", name: "Descartar", keys: "Alt+X" },
  ]),
];
