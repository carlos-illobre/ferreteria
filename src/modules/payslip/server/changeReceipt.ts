// RF-RS-04 RF-RS-13 RF-RS-26 RF-RS-27: what is written in a receipt before it is issued: what happened in the month, the amounts nobody
// works out here, and what is written over a line. Each works it out again and, once sent, leaves it «para revisar». They answer the new
// version.
import { writtenAmounts } from "../shared/factProblems";
import { correctionSchema, monthAmountsSchema, newsSchema } from "../shared/receiptSchemas";
import type { Corrections } from "../shared/receiptViews";
import type { MonthAmounts } from "../shared/settleMonth";
import { keptAmounts, type SentAmounts, standingAmounts } from "../shared/writtenFor";
import { checked } from "./checked";
import { type AskedReceipt, openReceipt, type StoredReceipt } from "./openReceipt";
import { payslipRefusals } from "./payslipRefusals";
import type { PayslipWrite } from "./payslipWrite";
import { readRecord } from "./readRecord";
import { seenOf, type WorkedReceipt, workReceipt } from "./workReceipt";
import { writeReceipt } from "./writeReceipt";
import { newsIn, writtenMonth } from "./writtenMonth";

const change = async (
  write: PayslipWrite,
  asked: AskedReceipt,
  changesTo: (receipt: StoredReceipt) => Partial<StoredReceipt> | Promise<Partial<StoredReceipt>>,
): Promise<{ version: number; worked: WorkedReceipt }> => {
  const opened = await openReceipt(write, asked, "change");
  const changes = await changesTo(opened.receipt);
  const worked = await workReceipt(write.db, { ...opened.receipt, ...changes });
  const version = await writeReceipt(write, opened, {
    ...{ ...changes, worked: seenOf(worked) },
    ...{ approved_at: null, approved_by: null },
  });
  return { version, worked };
};

const changeTrue = async (...asked: Parameters<typeof change>): Promise<number> => {
  const { version, worked } = await change(...asked);
  if (worked.problems.length > 0) throw payslipRefusals.impossible();
  return version;
};

export const saveNews = async (
  write: PayslipWrite,
  { news, ...asked }: AskedReceipt & { news: unknown },
): Promise<number> => {
  const written = checked(newsSchema, news);
  // What was written for some days of vacation is not of others: it is asked again.
  const amountsFor = (receipt: StoredReceipt): Partial<StoredReceipt> => {
    if (newsIn(receipt.news).vacationDays === written.vacationDays) return {};
    // Undefined, it is not written.
    const amounts = JSON.parse(receipt.amounts) as MonthAmounts;
    return { amounts: JSON.stringify({ ...amounts, vacation: undefined }) };
  };
  return changeTrue(write, asked, (receipt) => ({ news: JSON.stringify(written), ...amountsFor(receipt) }));
};

// The page writes one at a time and sends the others as it has them. One that has to be asked again, sent as it was along with another, is
// from a page opened before the change: whoever wrote has not seen it.
const isFromBefore = (stored: MonthAmounts, standing: MonthAmounts, written: SentAmounts): boolean => {
  const others = (Object.keys(written) as (keyof MonthAmounts)[]).filter(
    (id) => written[id] !== standing[id],
  );
  return others.length > 1 && others.some((id) => written[id] === stored[id]);
};

const amountsTo = async (
  { db }: PayslipWrite,
  written: SentAmounts,
  receipt: StoredReceipt,
): Promise<{ standing: MonthAmounts; changes: Partial<StoredReceipt> }> => {
  const record = await readRecord(db, receipt.employee_id);
  const stored = { month: receipt.month, ...writtenMonth(receipt) };
  const standing = standingAmounts(record, stored);
  if (isFromBefore(stored.amounts, standing, written)) throw payslipRefusals.changed();
  return { standing, changes: { amounts: JSON.stringify(keptAmounts(record, stored, written)) } };
};

export const saveAmounts = async (
  write: PayslipWrite,
  { amounts, ...asked }: AskedReceipt & { amounts: unknown },
): Promise<number> => {
  const written = checked(monthAmountsSchema, amounts);
  let isTakingOff = false;
  const { version, worked } = await change(write, asked, async (receipt) => {
    const { standing, changes } = await amountsTo(write, written, receipt);
    isTakingOff = Object.entries(written).every(
      ([id, cents]) => standing[id as keyof MonthAmounts] === cents,
    );
    return changes;
  });
  // The others as they were: it is always possible, one at a time, as with a correction.
  if (isTakingOff) return version;
  // Not even a zero, for a line this person does not have.
  const has = (id: string): boolean => worked.settled.facts.concepts.some((concept) => concept.id === id);
  const isAskedFor = writtenAmounts.every((id) => written[id] === undefined || has(id));
  if (!isAskedFor || worked.problems.length > 0) throw payslipRefusals.impossible();
  return version;
};

export const correctLine = async (
  write: PayslipWrite,
  { correction, ...asked }: AskedReceipt & { correction: unknown },
): Promise<number> => {
  const { line, written } = checked(correctionSchema, correction);
  const by = { by: write.userId, at: write.now };
  const corrected = ({ corrections }: StoredReceipt): Partial<StoredReceipt> => {
    const all = Object.entries(JSON.parse(corrections) as Corrections);
    const others = Object.fromEntries(all.filter(([id]) => id !== line));
    return { corrections: JSON.stringify(written ? { ...others, [line]: { ...written, ...by } } : others) };
  };
  // Taking one off is always possible: it may be what makes the others impossible.
  return written ? changeTrue(write, asked, corrected) : (await change(write, asked, corrected)).version;
};

// «Calcular de nuevo»: what was corrected by hand stays (CU-26).
export const recalculate = async (write: PayslipWrite, asked: AskedReceipt): Promise<number> =>
  (await change(write, asked, () => ({}))).version;
