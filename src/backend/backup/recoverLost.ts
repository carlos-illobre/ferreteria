// RF-CF-33, ADR-0048 §20: what going back to a database would lose, with numbers: what the one in use has and the other does not,
// of what a person recognises as work done. Each by its id, so what was changed or deleted since is not counted.
import type { Kysely } from "kysely";
import { countText } from "@modules/es-ar/shared/countText";
import { formatMoney } from "@modules/es-ar/shared/formatMoney";
import { sumBy } from "@shared/arrays/sumBy";
import type { Database } from "@backend/db/schema";

const tables = {
  receiving: ["recepción", "recepciones"],
  account_payment: ["cobro de cuenta corriente", "cobros de cuenta corriente"],
  sale_return: ["devolución", "devoluciones"],
  purchase_order: ["pedido a un proveedor", "pedidos a proveedores"],
  list_import: ["planilla importada", "planillas importadas"],
  customer: ["cliente nuevo", "clientes nuevos"],
  product: ["producto nuevo", "productos nuevos"],
  payslip_receipt: ["recibo de sueldo", "recibos de sueldo"],
} as const;

type Counted = keyof typeof tables;

const idsOf = async (db: Kysely<Database>, table: Counted | "sale"): Promise<Set<string>> =>
  new Set((await db.selectFrom(table).select("id").execute()).map(({ id }) => id));

const lostSales = async (live: Kysely<Database>, other: Kysely<Database>): Promise<string[]> => {
  const there = await idsOf(other, "sale");
  const sales = await live.selectFrom("sale").select(["id", "total_cents"]).execute();
  const lost = sales.filter(({ id }) => !there.has(id));
  if (lost.length === 0) return [];
  const total = sumBy(lost, ({ total_cents }) => total_cents) / 100;
  return [`${countText(lost.length, "venta")} por ${formatMoney(total)}`];
};

export const recoverLost = async (live: Kysely<Database>, other: Kysely<Database>): Promise<string[]> => {
  const lost = await lostSales(live, other);
  for (const [table, [one, many]] of Object.entries(tables)) {
    const there = await idsOf(other, table as Counted);
    const count = [...(await idsOf(live, table as Counted))].filter((id) => !there.has(id)).length;
    if (count > 0) lost.push(`${count} ${count === 1 ? one : many}`);
  }
  return lost;
};
