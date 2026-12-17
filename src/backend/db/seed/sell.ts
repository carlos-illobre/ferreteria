// The invented customers Vender offers (CU-09, RF-VE-03, RF-VE-04) for `pnpm dev:full` and the end-to-end tests:
// a company with invoice A that does not buy on account and a plumber who does. Invented names only.
import type { Kysely } from "kysely";
import type { Database } from "../schema";

const id = (n: number): string => `00000000-0000-7000-8000-${String(n).padStart(12, "0")}`;

export const seed = async (db: Kysely<Database>, clock: Date): Promise<void> => {
  const row = { description: "", logo_hash: null, blocked_at: null, created_at: clock.toISOString() };
  await db
    .insertInto("customer")
    .values([
      {
        ...row,
        id: id(501),
        name: "Constructora Los Álamos",
        invoice_type: "A",
        cuit: "30-00000000-0",
        can_use_account: 0,
      },
      { ...row, id: id(502), name: "Plomería Ruiz", invoice_type: "B", cuit: null, can_use_account: 1 },
    ])
    .execute();
};
