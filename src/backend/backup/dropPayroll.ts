// RF-CF-23 RF-RS-45: only who the SuperAdministrador chooses sees the salaries, and preproduction has its own people: the businesses,
// the employees and what the accountant filled in go from the restored database before the app starts on it.
import type { Kysely } from "kysely";
import type { Database } from "@backend/db/schema";

const tables = ["payslip_setting", "payslip_scale", "payslip_employee", "payslip_business"] as const;

export const dropPayroll = async (restored: Kysely<Database>): Promise<void> => {
  for (const table of tables) await restored.deleteFrom(table).execute();
};
