// The kinds of target of Ferrebress's audit tables, in words (ADR-0050 §1.2, RF-AU-19): «Producto», «Cliente»… and,
// for those that may be renamed or deleted, where their name of today is: a customer or a supplier has no name in the
// record (§8), so the screen only ever sees today's.
type Named = "customer" | "supplier" | "product" | "role" | "fixed_cost";

export interface TargetKind {
  name: string;
  // The table and column of its name today, by its id.
  // A person's is their name, or their email while they have none (as the entry kept it: S4 UI-12).
  today?: { table: Named; column: "name" } | { table: "authorized_user"; column: "name"; orElse: "email" };
}

const named = (table: Named) => ({ table, column: "name" }) as const;

export const targetKinds: Readonly<Record<string, TargetKind>> = {
  anomaly: { name: "Anomalía" },
  cashRegister: { name: "Caja" },
  costCategory: { name: "Categoría de costos" },
  customer: { name: "Cliente", today: named("customer") },
  diagram: { name: "Diagrama" },
  feedback: { name: "Sugerencia" },
  fixedCost: { name: "Costo fijo", today: named("fixed_cost") },
  invoice: { name: "Factura" },
  // CU-25: one that waited for a review, also if it was never recorded.
  offlineSale: { name: "Venta sin internet" },
  order: { name: "Pedido" },
  param: { name: "Parámetro" },
  person: { name: "Persona", today: { table: "authorized_user", column: "name", orElse: "email" } },
  product: { name: "Producto", today: named("product") },
  publicSetting: { name: "Dato público" },
  role: { name: "Rol", today: named("role") },
  sale: { name: "Venta" },
  secret: { name: "Clave" },
  supplier: { name: "Proveedor", today: named("supplier") },
};
