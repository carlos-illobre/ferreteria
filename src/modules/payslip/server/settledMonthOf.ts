// RF-RS-60 to RF-RS-62: an employee's month from what is stored, and what still stops its approval.
import type { Kysely } from "kysely";
import { type AskedMonth, type SettledMonth, settleMonth } from "../shared/settleMonth";
import { readRecord } from "./readRecord";
import type { PayslipTables } from "./tables";

export const settledMonthOf = async (
  db: Kysely<PayslipTables>,
  employeeId: string,
  asked: AskedMonth,
): Promise<SettledMonth> => settleMonth(await readRecord(db, employeeId), asked);
