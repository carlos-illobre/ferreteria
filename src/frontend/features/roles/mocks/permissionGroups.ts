// CU-19 RF-US-15: the permissions, grouped by screen, as docs/requerimientos/permisos.md names them (the catalog
// each feature declares replaces this copy when the screen is connected).
import type { PermissionGroup, PermissionInfo } from "@shared/roles/types";

const p = (id: string, name: string, desc: string): PermissionInfo => ({ id, name, desc, needs: [] });

const needing = (needs: string[], permission: PermissionInfo): PermissionInfo => ({ ...permission, needs });

const exclusive = (id: string, name: string, desc: string): PermissionInfo => ({
  ...p(id, name, desc),
  isExclusive: true,
});

export const permissionGroups: PermissionGroup[] = [
  {
    name: "Vender",
    permissions: [
      p(
        "sell.charge",
        "Vender",
        "Armar una venta y cobrarla, también a cuenta corriente y con precio a mano.",
      ),
    ],
  },
  {
    name: "Productos y ficha",
    permissions: [
      p(
        "products.view",
        "Ver productos",
        "Buscar productos y ver su ficha: precio, cómo se forma, stock, ubicación e historial.",
      ),
      needing(
        ["products.view"],
        p(
          "products.edit",
          "Cambiar productos",
          "Asociar códigos de barras, sacar fotos, cambiar ubicación y mínimo, elegir el % de ganancia y dar de baja unidades, desde cualquier pantalla.",
        ),
      ),
    ],
  },
  {
    name: "Planillas e Historial",
    permissions: [
      p(
        "lists.import",
        "Listas de precios",
        "Ver las listas de cada proveedor, importar planillas y ver el historial de precios.",
      ),
    ],
  },
  {
    name: "Inventario",
    permissions: [p("count.save", "Contar stock", "Ver el avance del inventario y cargar lo contado.")],
  },
  {
    name: "Recepción",
    permissions: [
      p(
        "receive.save",
        "Recibir mercadería",
        "Sacar la foto del remito, revisarlo y sumar la mercadería al stock.",
      ),
    ],
  },
  {
    name: "Pedidos",
    permissions: [
      p("orders.manage", "Pedidos", "Ver, armar, mandar, cancelar y borrar pedidos a proveedores."),
    ],
  },
  {
    name: "Facturas",
    permissions: [
      p(
        "invoices.manage",
        "Facturas de proveedores",
        "Ver lo que se debe a cada proveedor, cargar facturas y marcarlas pagadas.",
      ),
    ],
  },
  {
    name: "Ventas del día y caja",
    permissions: [
      p("sales.view", "Ver ventas", "Ver las ventas de cualquier día y los totales por medio de pago."),
      needing(
        ["sales.view"],
        p("sales.void", "Anular y devolver", "Anular una venta o devolver productos, con su motivo."),
      ),
      needing(
        ["sales.view"],
        p("sales.paper", "Ventas en papel", "Cargar las ventas anotadas en el cuaderno."),
      ),
      needing(["sales.view"], p("cash.manage", "Caja", "Abrir, cerrar y volver a abrir la caja.")),
    ],
  },
  {
    name: "Clientes",
    permissions: [
      p("customers.view", "Ver clientes", "Ver los clientes, lo que deben y sus compras y pagos."),
      needing(
        ["customers.view"],
        p("customers.edit", "Cambiar clientes", "Agregar, editar, bloquear, desbloquear y borrar clientes."),
      ),
      needing(
        ["customers.view"],
        p("customers.charge", "Cobrar cuentas", "Cobrarle a un cliente lo que debe, todo o una parte."),
      ),
    ],
  },
  {
    name: "Costos fijos",
    permissions: [
      p("expenses.manage", "Costos fijos", "Ver, anotar y confirmar los costos fijos e impuestos."),
    ],
  },
  {
    name: "Reportes",
    permissions: [
      p("reports.view", "Reportes", "Ver cuánto se vendió, la ganancia, los costos y el resultado."),
    ],
  },
  {
    name: "Anomalías",
    permissions: [
      p("anomalies.view", "Ver anomalías", "Ver la lista de anomalías y su detalle."),
      needing(
        ["anomalies.view"],
        p(
          "anomalies.resolve",
          "Resolver anomalías",
          "Marcarlas revisadas y usar sus arreglos de un toque (precio, recuento, vincular, pedir el lector).",
        ),
      ),
    ],
  },
  {
    name: "Sugerencias",
    permissions: [
      p(
        "feedback.manage",
        "Sugerencias",
        "Ver los reportes de errores y mejoras y marcarlos hechos o descartados.",
      ),
    ],
  },
  {
    name: "Administración",
    permissions: [
      p("params.edit", "Parámetros", "Cambiar los parámetros de todos y las categorías de costos fijos."),
      p(
        "users.manage",
        "Autorizar correos",
        "Agregar correos que pueden entrar y quitar los de quienes no tienen un rol fijo.",
      ),
      p(
        "users.roles",
        "Dar roles",
        "Dar y quitar los roles que no son fijos a otras personas que no tienen Administrador.",
      ),
      p("users.rolesSelf", "Darse roles", "Darse y quitarse a uno mismo los roles que no son fijos."),
      exclusive(
        "fixed.rolesOfAdmin",
        "Roles de un Administrador",
        "Dar y quitar los roles que no son fijos a otra persona que tiene Administrador.",
      ),
      exclusive(
        "fixed.giveAdmin",
        "Dar o quitar Administrador",
        "Dar o quitar el rol Administrador a cualquier persona, también a uno mismo.",
      ),
      exclusive(
        "fixed.giveSuperAdmin",
        "Dar o quitar SuperAdministrador",
        "Dar el rol SuperAdministrador a otra persona, o quitárselo; nunca a uno mismo.",
      ),
      exclusive(
        "fixed.removeAccount",
        "Quitar cuentas con rol fijo",
        "Quitar el correo de alguien que tiene Administrador o SuperAdministrador (nunca el propio).",
      ),
    ],
  },
  {
    name: "Roles",
    permissions: [
      p(
        "roles.manage",
        "Roles",
        "Crear roles; renombrar, borrar y sumar o sacar permisos a los roles que no son fijos.",
      ),
      exclusive(
        "fixed.editAdmin",
        "Cambiar el rol Administrador",
        "Sumarle o sacarle permisos al rol Administrador (nunca uno exclusivo).",
      ),
    ],
  },
];
