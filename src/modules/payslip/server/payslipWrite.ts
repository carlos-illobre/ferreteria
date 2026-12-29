// What every operation that writes gets (ADR-0061 §1): the host's open transaction, so the module's writes and the host's own
// commit or roll back together; who acts and when.
import type { Transaction } from "kysely";
import type { PayslipTables } from "./tables";

export interface PayslipWrite {
  db: Transaction<PayslipTables>;
  userId: string;
  now: string;
}
