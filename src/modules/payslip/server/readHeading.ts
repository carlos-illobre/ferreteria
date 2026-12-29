// RF-RS-07 RF-RS-09 RF-RS-66: a receipt's heading and its logo, as the business, the employee and the accountant's data are now.
import type { Kysely } from "kysely";
import type { MonthFacts } from "../shared/monthTypes";
import { categoryFrom } from "../shared/settledValues";
import { readerFor } from "../shared/settingReader";
import { headingOf, type SeenHeading } from "./headingOf";
import { readRecord } from "./readRecord";
import type { PayslipTables } from "./tables";

export const readHeading = async (
  db: Kysely<PayslipTables>,
  employeeId: string,
  facts: MonthFacts,
): Promise<{ heading: SeenHeading; logo: string | null; category: string }> => {
  const people = db.selectFrom("payslip_employee").selectAll().where("id", "=", employeeId);
  const employee = await people.executeTakeFirstOrThrow();
  const businesses = db.selectFrom("payslip_business").selectAll();
  const business = await businesses.where("id", "=", employee.business_id).executeTakeFirstOrThrow();
  const read = readerFor(await readRecord(db, employeeId), facts.month);
  const known = { category: categoryFrom(read).name, bank: read("depositBank").content };
  const heading = headingOf({ business, employee, ...known, facts });
  return { heading, logo: business.logo, category: known.category };
};
