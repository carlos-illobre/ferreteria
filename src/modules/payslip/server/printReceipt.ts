// RF-RS-32 to RF-RS-35 ADR-0061 §5: a receipt's sheet and its PDF, from what is stored now.
import type { Kysely } from "kysely";
import { categoryFrom } from "../shared/settledValues";
import { readerFor } from "../shared/settingReader";
import type { ReceiptLine } from "../shared/receiptViews";
import { headingOf, type Printed } from "./headingOf";
import type { StoredReceipt } from "./openReceipt";
import type { PayslipSheet } from "./payslipSheet";
import { readRecord } from "./readRecord";
import { renderPayslip } from "./renderPayslip";
import { sheetOf } from "./sheetOf";
import type { PayslipTables } from "./tables";
import type { WorkedReceipt } from "./workReceipt";

export interface Print {
  // «Original, para firmar».
  copies: readonly string[];
  stamp: string | null;
  // The hour it says it was made.
  now: string;
}
// Two alike: one is signed and stays in the business, the other is the employee's (RF-RS-41).
export const bothCopies = ["Original, para firmar", "Copia para el empleado"];

// logo: in base64.
export const pdfOf = async (
  sheet: PayslipSheet,
  logo: string | null,
  { copies, stamp, now }: Print,
): Promise<Buffer> => {
  const png = logo === null ? null : new Uint8Array(Buffer.from(logo, "base64"));
  return renderPayslip(sheet, { copies, stamp, logo: png, madeAt: new Date(now) });
};

export const sheetFor = async (
  db: Kysely<PayslipTables>,
  { employee_id: id, month }: Pick<StoredReceipt, "employee_id" | "month">,
  { settled: { facts }, lines, issued }: WorkedReceipt & { lines: ReceiptLine[] } & Pick<Printed, "issued">,
): Promise<{ sheet: PayslipSheet; logo: string | null }> => {
  const people = db.selectFrom("payslip_employee").selectAll().where("id", "=", id);
  const employee = await people.executeTakeFirstOrThrow();
  const businesses = db.selectFrom("payslip_business").selectAll();
  const business = await businesses.where("id", "=", employee.business_id).executeTakeFirstOrThrow();
  const read = readerFor(await readRecord(db, id), month);
  const known = { category: categoryFrom(read).name, bank: read("depositBank").content };
  const sheet = sheetOf(facts, lines, headingOf({ business, employee, ...known, facts, issued }));
  return { sheet, logo: business.logo };
};
