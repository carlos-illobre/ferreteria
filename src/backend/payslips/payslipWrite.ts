// Every write of Recibos de sueldo (ADR-0061 §1, ADR-0022 §5): the module's operation in one transaction of Ferrebress, with who acts
// and when; and its reads, which take the database as their own tables.
import type { Context } from "hono";
import type { Kysely, Transaction } from "kysely";
import type { AppEnv } from "@backend/app/appEnv";
import type { PayslipWrite } from "@modules/payslip/server/payslipWrite";
import type { PayslipTables } from "@modules/payslip/server/tables";

export const payslipWrite = <T>(
  c: Context<AppEnv>,
  operation: (write: PayslipWrite) => Promise<T>,
  // Another than who asks only for what somebody else allowed before (linkPhone.ts).
  userId = c.var.session.userId,
): Promise<T> => {
  const { db, clock } = c.var;
  return db.transaction().execute((trx) =>
    operation({
      ...{ db: trx as unknown as Transaction<PayslipTables>, userId },
      now: clock().toISOString(),
    }),
  );
};

export const payslipDb = (c: Context<AppEnv>): Kysely<PayslipTables> =>
  c.var.db as unknown as Kysely<PayslipTables>;
