// Invented entries of Actividad (P-21, CU-21, ADR-0046): what three invented accounts did this week, the newest
// first, with every state the screen draws: done and not done, red ones, a secret or personal field, a target
// renamed («(hoy: …)») or deleted («Cliente borrado»), the system's summary and the device's own time.
// Addresses from the documentation range (RFC 5737), never a real one.
import type { AuditTarget } from "@modules/audit/shared/types";
import type { ActivityEntry, ActivityPerson, ActivityTarget } from "@shared/audit/types";

export const mockPeople: ActivityPerson[] = [
  { id: "u1", name: "Usuario de prueba", email: "usuario1@ejemplo.com" },
  { id: "u2", name: "Usuario 2", email: "usuario2@ejemplo.com" },
  { id: "u3", name: "Usuario 3", email: "usuario3@ejemplo.com" },
];

const [me, two, three] = mockPeople as [ActivityPerson, ActivityPerson, ActivityPerson];

const kindNames: Record<string, string> = {
  product: "Producto",
  customer: "Cliente",
  supplier: "Proveedor",
  person: "Persona",
  role: "Rol",
  sale: "Venta",
  order: "Pedido",
  cashRegister: "Caja",
};

// A target as the entry keeps it (no name for a customer or a supplier) and as the screen shows it: one name, or
// the one then and today's.
const to = (kind: string, id: string, name: string | [string | null, string | null]): ActivityTarget => {
  const [nameThen, nameNow] = typeof name === "string" ? [name, name] : name;
  return { kind, id, kindName: kindNames[kind] ?? kind, nameThen, nameNow };
};

const kept = ({ kind, id, nameThen }: ActivityTarget): AuditTarget => ({ kind, id, name: nameThen });

const phone = { device: "Celular", ip: "192.0.2.41" };
const computer = { device: "Computadora", ip: "192.0.2.14" };

interface Spec extends Partial<Omit<ActivityEntry, "where" | "targets">> {
  id: string;
  type: string;
  who: ActivityPerson;
  when: string;
  day: string;
  at: string;
  serverAt: string;
  where: { device: string; ip: string; screen: string; session: string };
}

let seq = 12345;

const entry = ({ shown = [], ...spec }: Spec): ActivityEntry => ({
  seq: seq--,
  userId: spec.who.id,
  outcome: spec.refusal ? "rejected" : "done",
  outcomeCode: spec.refusal ? "refused" : null,
  counts: {},
  changes: [],
  summary: [],
  reasons: [],
  ...spec,
  targets: shown.map(kept),
  shown,
});

const today = { day: "Hoy" };
const yesterday = { day: "Ayer" };
const wednesday = { day: "Miércoles 9 de diciembre" };
const monday = { day: "Lunes 7 de diciembre" };
const older = { day: "Viernes 20 de noviembre" };

const counter = { permission: "Vender", roles: ["Mostrador"] };
const asAdmin = (permission: string): { permission: string; roles: string[] } => ({
  permission,
  roles: ["Administrador"],
});

export const mockEntries: ActivityEntry[] = [
  entry({
    ...{ id: "a1", type: "sell.charged", who: two, when: "09:58", ...today },
    ...{ at: "2026-12-11T12:58:00Z", serverAt: "Viernes 11/12/2026, 09:58:12" },
    shown: [to("sale", "s187", "venta 0187")],
    summary: ["3 productos vendidos por $ 48.600, en efectivo", "Se descontó el stock de 3 productos"],
    where: { ...phone, screen: "Vender", session: "7F3A21C9" },
    reasons: [counter],
  }),
  entry({
    ...{ id: "a2", type: "sell.charged", who: two, when: "09:41", ...today },
    ...{ at: "2026-12-11T12:41:00Z", serverAt: "Viernes 11/12/2026, 09:41:37" },
    refusal: "No había stock suficiente de Tarugo 8 mm con tope: quedaban 4 y se querían vender 10.",
    where: { ...phone, screen: "Vender", session: "7F3A21C9" },
    reasons: [counter],
  }),
  entry({
    ...{ id: "a3", type: "product.markupSaved", who: me, when: "09:30", ...today },
    ...{ at: "2026-12-11T12:30:00Z", serverAt: "Viernes 11/12/2026, 09:30:05" },
    shown: [to("product", "p6", "Tornillo 6 mm")],
    changes: [
      {
        record: "Producto Tornillo 6 mm",
        fields: [{ name: "% de ganancia", before: "50 %", after: "100 %" }],
      },
    ],
    where: { ...computer, screen: "Productos", session: "2B9E04D7" },
    reasons: [{ permission: "Cambiar productos", roles: ["Encargado"] }],
  }),
  entry({
    ...{ id: "a4", type: "receive.saved", who: three, when: "09:12", ...today },
    ...{ at: "2026-12-11T12:12:00Z", serverAt: "Viernes 11/12/2026, 09:12:48" },
    counts: { lines: 12, corrected: 1 },
    shown: [to("supplier", "erpa", [null, "ERPA"]), to("order", "o42", "P-0042")],
    summary: ["Se sumó el stock de 12 productos", "La factura A 0004-00018560 pasó a Facturas"],
    where: { device: "Celular", ip: "192.0.2.57", screen: "Recepción", session: "C41D9A02" },
    reasons: [{ permission: "Recibir mercadería", roles: ["Depósito"] }],
  }),
  entry({
    ...{ id: "a5", type: "admin.roleGiven", who: me, when: "08:55", ...today },
    ...{ at: "2026-12-11T11:55:00Z", serverAt: "Viernes 11/12/2026, 08:55:20" },
    refusal: "Canceló la confirmación: no confirmó que era quien hacía el cambio.",
    shown: [to("role", "admin", "Administrador"), to("person", "u2", "usuario2@ejemplo.com")],
    where: { ...computer, screen: "Administración", session: "2B9E04D7" },
    reasons: [{ permission: "Dar o quitar Administrador", roles: ["SuperAdministrador"] }],
  }),
  entry({
    ...{ id: "a6", type: "admin.roleGiven", who: me, when: "08:52", ...today },
    ...{ at: "2026-12-11T11:52:00Z", serverAt: "Viernes 11/12/2026, 08:52:03" },
    shown: [to("role", "deposito", "Depósito"), to("person", "u3", "usuario3@ejemplo.com")],
    changes: [{ record: "Roles de usuario3@ejemplo.com", fields: [{ name: "Rol", after: "Depósito" }] }],
    where: { ...computer, screen: "Administración", session: "2B9E04D7" },
    reasons: [asAdmin("Dar roles")],
  }),
  entry({
    ...{ id: "a7", type: "login.signedInGoogle", who: me, when: "08:47", ...today },
    ...{ at: "2026-12-11T11:47:00Z", serverAt: "Viernes 11/12/2026, 08:47:41" },
    where: { ...computer, screen: "Ingreso", session: "2B9E04D7" },
  }),
  entry({
    ...{ id: "a8", type: "sales.cashClosed", who: two, when: "19:02", ...yesterday },
    ...{ at: "2026-12-10T22:02:00Z", serverAt: "Jueves 10/12/2026, 19:02:16" },
    shown: [to("cashRegister", "c1210", "caja del jueves 10/12")],
    changes: [
      { record: "Caja del jueves 10/12", fields: [{ name: "Efectivo contado", after: "$ 312.400" }] },
    ],
    summary: ["Faltaron $ 2.000 de efectivo: quedó en Anomalías"],
    where: { ...phone, screen: "Ventas del día y caja", session: "7F3A21C9" },
    reasons: [{ permission: "Caja", roles: ["Mostrador"] }],
  }),
  entry({
    ...{ id: "a9", type: "customers.changed", who: me, when: "18:40", ...yesterday },
    ...{ at: "2026-12-10T21:40:00Z", serverAt: "Jueves 10/12/2026, 18:40:09" },
    shown: [to("customer", "k1", [null, "Constructora Los Álamos"])],
    changes: [
      {
        record: "Cliente",
        fields: [
          { name: "CUIT", isHidden: true },
          { name: "Puede llevar a cuenta", before: "No", after: "Sí" },
        ],
      },
    ],
    where: { ...computer, screen: "Cliente", session: "5E07B3F1" },
    reasons: [{ permission: "Cambiar clientes", roles: ["Encargado"] }],
  }),
  entry({
    ...{ id: "a10", type: "product.writtenOff", who: three, when: "17:25", ...yesterday },
    ...{ at: "2026-12-10T20:25:00Z", serverAt: "Jueves 10/12/2026, 17:25:52" },
    shown: [to("product", "p31", "Silicona acética Fixnova A300")],
    changes: [
      {
        record: "Producto Silicona acética Fixnova A300",
        fields: [{ name: "Stock", before: "14 un.", after: "12 un." }],
      },
    ],
    summary: ["Motivo: Rota"],
    where: { device: "Celular", ip: "192.0.2.57", screen: "Inventario", session: "C41D9A02" },
    reasons: [{ permission: "Contar stock", roles: ["Depósito"] }],
  }),
  entry({
    ...{ id: "a11", type: "lists.imported", who: me, when: "16:10", ...yesterday },
    ...{ at: "2026-12-10T19:10:00Z", serverAt: "Jueves 10/12/2026, 16:10:30" },
    counts: { prices: 3000, newProducts: 12 },
    shown: [to("supplier", "erpa", [null, "ERPA"])],
    summary: [
      "3.000 precios cambiados",
      "12 productos nuevos",
      "El detalle de cada precio está en Historial",
    ],
    where: { ...computer, screen: "Planillas", session: "5E07B3F1" },
    reasons: [{ permission: "Listas de precios", roles: ["Encargado"] }],
  }),
  entry({
    ...{ id: "a12", type: "customers.charged", who: two, when: "15:33", ...yesterday },
    ...{ at: "2026-12-10T18:33:00Z", serverAt: "Jueves 10/12/2026, 15:33:04" },
    deviceAt: "Jueves 10/12/2026, 15:20:41 (esperó la conexión)",
    shown: [to("customer", "k2", [null, "Plomería Ruiz"])],
    changes: [{ record: "Cuenta corriente", fields: [{ name: "Pago en efectivo", after: "$ 50.000" }] }],
    where: { ...phone, screen: "Cliente", session: "7F3A21C9" },
    reasons: [{ permission: "Cobrar cuentas", roles: ["Mostrador"] }],
  }),
  entry({
    ...{ id: "a13", type: "orders.cancelled", who: me, when: "11:05", ...yesterday },
    ...{ at: "2026-12-10T14:05:00Z", serverAt: "Jueves 10/12/2026, 11:05:58" },
    shown: [to("order", "o41", "P-0041")],
    changes: [
      { record: "Pedido P-0041", fields: [{ name: "Estado", before: "Enviado", after: "Cancelado" }] },
    ],
    where: { ...computer, screen: "Pedido", session: "5E07B3F1" },
    reasons: [{ permission: "Pedidos", roles: ["Encargado"] }],
  }),
  entry({
    ...{ id: "a14", type: "orders.draftSaved", who: three, when: "10:20", ...yesterday },
    ...{ at: "2026-12-10T13:20:00Z", serverAt: "Jueves 10/12/2026, 10:20:11" },
    refusal: "Otra persona lo cambió antes: se volvió a mostrar el pedido como quedó.",
    shown: [to("order", "o43", "P-0043")],
    where: { device: "Celular", ip: "192.0.2.57", screen: "Pedido", session: "C41D9A02" },
    reasons: [{ permission: "Pedidos", roles: ["Depósito"] }],
  }),
  entry({
    ...{ id: "a15", type: "admin.paramsSaved", who: me, when: "18:00", ...wednesday },
    ...{ at: "2026-12-09T21:00:00Z", serverAt: "Miércoles 9/12/2026, 18:00:27" },
    changes: [
      {
        record: "Parámetros",
        fields: [
          { name: "Recargo con crédito", before: "10 %", after: "12 %" },
          { name: "Múltiplo de redondeo", before: "$ 500", after: "$ 1.000" },
        ],
      },
    ],
    where: { ...computer, screen: "Administración", session: "9A6C55E0" },
    reasons: [asAdmin("Parámetros")],
  }),
  entry({
    ...{ id: "a16", type: "customers.removed", who: two, when: "08:30", ...wednesday },
    ...{ at: "2026-12-09T11:30:00Z", serverAt: "Miércoles 9/12/2026, 08:30:44" },
    shown: [to("customer", "k9", [null, null])],
    changes: [
      {
        record: "Cliente",
        fields: [
          { name: "Nombre", isHidden: true },
          { name: "Factura", before: "B" },
        ],
      },
    ],
    where: { ...phone, screen: "Clientes", session: "3D8F6B12" },
    reasons: [{ permission: "Cambiar clientes", roles: ["Mostrador"] }],
  }),
  entry({
    ...{ id: "a17", type: "admin.userRemoved", who: me, when: "12:10", ...monday },
    ...{ at: "2026-12-07T15:10:00Z", serverAt: "Lunes 7/12/2026, 12:10:19" },
    shown: [to("person", "u4", "usuario4@ejemplo.com")],
    changes: [{ record: "Quién puede entrar", fields: [{ name: "Correo", before: "usuario4@ejemplo.com" }] }],
    where: { device: "Celular", ip: "192.0.2.41", screen: "Administración", session: "E2A7C9B4" },
    reasons: [
      {
        permission: "Quitar cuentas con rol fijo",
        roles: ["SuperAdministrador"],
        confirmation: "Con la huella, a las 12:10",
      },
    ],
  }),
  entry({
    ...{ id: "a18", type: "count.saved", who: three, when: "09:15", ...monday },
    ...{ at: "2026-12-07T12:15:00Z", serverAt: "Lunes 7/12/2026, 09:15:02" },
    shown: [to("product", "p12", "Cemento de contacto Fixnova 250 cc")],
    changes: [
      {
        record: "Producto Cemento de contacto Fixnova 250 cc",
        fields: [{ name: "Stock", before: "8 un.", after: "6 un." }],
      },
    ],
    where: { device: "Celular", ip: "192.0.2.57", screen: "Inventario", session: "C41D9A02" },
    reasons: [{ permission: "Contar stock", roles: ["Depósito"] }],
  }),
  entry({
    ...{ id: "a19", type: "roles.saved", who: me, when: "17:40", ...older },
    ...{ at: "2026-11-20T20:40:00Z", serverAt: "Viernes 20/11/2026, 17:40:33" },
    shown: [to("role", "mostrador", ["Cajero", "Mostrador"])],
    changes: [
      {
        record: "Rol Cajero",
        fields: [
          {
            name: "Descripción",
            before: "Cobrar en el mostrador.",
            after: "Vender, cobrar cuentas y abrir y cerrar la caja.",
          },
          { name: "Permiso", after: "Cobrar cuentas" },
        ],
      },
    ],
    where: { ...computer, screen: "Roles", session: "71F0D3A8" },
    reasons: [asAdmin("Roles")],
  }),
];
