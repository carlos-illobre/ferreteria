// RF-RS-43 RF-RS-59: the receipts, last month first, and one with its lines. An issued one is read from its own picture; one that is not, as it
// was last worked out, and it says so when the data changed since.
import type { Kysely } from "kysely";
import { hasHighDeductions } from "../shared/hasHighDeductions";
import type { Month } from "../shared/monthTypes";
import type { Corrections, ReceiptDetail, ReceiptLine, ReceiptRow } from "../shared/receiptViews";
import { totalsOf } from "../shared/totalsOf";
import { askedAmounts, askedNews, strayAmounts } from "../shared/askedMonth";
import { numberText } from "./headingOf";
import { isOutdated } from "./isOutdated";
import { nextReceiptNumber } from "./nextReceiptNumber";
import type { StoredReceipt } from "./openReceipt";
import { payslipRefusals } from "./payslipRefusals";
import type { PayslipSheet } from "./payslipSheet";
import type { PayslipTables } from "./tables";
import { waitingIn } from "./waitingIn";
import { type SeenReceipt, workReceipt } from "./workReceipt";
import { newsIn, writtenMonth } from "./writtenMonth";

const query = (db: Kysely<PayslipTables>) =>
  db
    .selectFrom("payslip_receipt")
    .innerJoin("payslip_employee", "payslip_employee.id", "payslip_receipt.employee_id")
    .leftJoin("payslip_receipt as replaced", "replaced.id", "payslip_receipt.replaces_id")
    .select(["payslip_employee.name", "payslip_employee.business_id as business_now"])
    .select(["replaced.number as replaced_number", "replaced.business_id as replaced_business"])
    .select([
      ...(["payslip_receipt.id", "payslip_receipt.version", "payslip_receipt.employee_id"] as const),
      ...(["payslip_receipt.business_id", "payslip_receipt.month", "payslip_receipt.status"] as const),
      ...(["payslip_receipt.number", "payslip_receipt.worked", "payslip_receipt.sheet"] as const),
      ...(["payslip_receipt.issued_on", "payslip_receipt.signed_on"] as const),
    ]);
type Found = Awaited<ReturnType<ReturnType<typeof query>["execute"]>>[number];

const linesOf = ({ worked }: Pick<StoredReceipt, "worked">): ReceiptLine[] | null =>
  (JSON.parse(worked) as SeenReceipt).lines;

const inWords = (number: number | null): string | null => (number === null ? null : numberText(number));

// Whose it is: as it was issued, or as it is now.
const ownersOf = (found: Found): Pick<ReceiptRow, "employeeName" | "businessId"> =>
  found.sheet === null
    ? { employeeName: found.name, businessId: found.business_now }
    : {
        employeeName: (JSON.parse(found.sheet) as PayslipSheet).employee.name,
        businessId: found.business_id,
      };

// The number is of its business: moved to another one before it was issued, it takes the place of none of theirs.
const replacedBy = (found: Found, { businessId }: Pick<ReceiptRow, "businessId">): string | null =>
  found.replaced_business === businessId ? inWords(found.replaced_number) : null;

const rowOf = (found: Found): ReceiptRow => {
  const lines = linesOf(found);
  const owners = ownersOf(found);
  return {
    ...{ id: found.id, version: found.version, employeeId: found.employee_id, month: found.month },
    ...owners,
    ...{ status: found.status, number: inWords(found.number), net: lines && totalsOf(lines).net },
    ...{ issuedOn: found.issued_on, signedOn: found.signed_on, replaces: replacedBy(found, owners) },
  };
};

export const readReceipts = async (db: Kysely<PayslipTables>): Promise<ReceiptRow[]> => {
  const found = await query(db)
    .orderBy("payslip_receipt.month", "desc")
    .orderBy("payslip_employee.name")
    .orderBy("payslip_receipt.number", "desc")
    .execute();
  return found.map(rowOf);
};

type Live = Omit<
  ReceiptDetail,
  keyof ReceiptRow | "news" | "corrections" | "lines" | "totals" | "voidReason"
>;
const closed: Omit<Live, "amounts"> = {
  ...{ pending: [], missing: [], problems: [], askedNews: [], askedAmounts: [] },
  strayAmounts: [],
  ...{ isOutdated: false, hasHighDeductions: false, nextNumber: null, canMakeAnother: false },
};

const canMakeAnother = async (db: Kysely<PayslipTables>, receipt: StoredReceipt): Promise<boolean> =>
  receipt.status === "voided" &&
  (await waitingIn(db, receipt.month as Month)).some(({ id }) => id === receipt.employee_id);

const liveOf = async (
  db: Kysely<PayslipTables>,
  receipt: StoredReceipt,
  businessId: string,
): Promise<Live> => {
  if (receipt.number !== null) {
    const { amounts } = writtenMonth(receipt);
    return { ...closed, amounts, canMakeAnother: await canMakeAnother(db, receipt) };
  }
  const worked = await workReceipt(db, receipt);
  const { settled, lines, missing, problems } = worked;
  const { amounts } = settled;
  return {
    ...{ pending: settled.pending.map(({ setting }) => setting), missing, problems },
    isOutdated: isOutdated(receipt.worked, worked),
    hasHighDeductions: lines !== null && hasHighDeductions(lines, settled.facts.concepts),
    nextNumber: receipt.status === "approved" ? numberText(await nextReceiptNumber(db, businessId)) : null,
    canMakeAnother: false,
    amounts,
    askedNews: askedNews(settled.facts),
    askedAmounts: askedAmounts(settled.facts, { amounts, missing }),
    strayAmounts: strayAmounts(settled.facts, amounts),
  };
};

export const readReceipt = async (db: Kysely<PayslipTables>, id: string): Promise<ReceiptDetail> => {
  const found = await query(db).where("payslip_receipt.id", "=", id).executeTakeFirst();
  if (!found) throw payslipRefusals.notFound();
  const whole = db.selectFrom("payslip_receipt").selectAll().where("id", "=", id);
  const receipt = await whole.executeTakeFirstOrThrow();
  const lines = linesOf(receipt);
  return {
    ...{ ...rowOf(found), lines, totals: lines && totalsOf(lines), voidReason: receipt.void_reason },
    news: newsIn(receipt.news),
    corrections: JSON.parse(receipt.corrections) as Corrections,
    ...(await liveOf(db, receipt, found.business_now)),
  };
};
