// CU-16, RF-RE-02 «deudas de clientes»: today, what every customer owes on account as Clientes says it (CU-14,
// RF-CC-04, RF-CC-05): the same accounts and debt rule (backend/app/openAccounts).
import type { Kysely } from "kysely";
import { openAccounts } from "@backend/app/openAccounts";
import type { Database } from "@backend/db/schema";
import { sumBy } from "@shared/arrays/sumBy";

export const customersOweOf = async (db: Kysely<Database>): Promise<number> =>
  sumBy([...(await openAccounts(db, null)).byCustomer.values()], ({ debt }) => debt);
