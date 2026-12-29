// RF-RS-04 RF-RS-13 RF-RS-26 RF-RS-27: what is written in a receipt before it is issued: what happened in the month, the amounts nobody
// works out here, and what is written over a line. Each works it out again and, once sent, leaves it «para revisar». They answer the new
// version.
import { correctionSchema, monthAmountsSchema, newsSchema } from "../shared/receiptSchemas";
import type { Corrections } from "../shared/receiptViews";
import { checked } from "./checked";
import { type AskedReceipt, openReceipt, type StoredReceipt } from "./openReceipt";
import { payslipRefusals } from "./payslipRefusals";
import type { PayslipWrite } from "./payslipWrite";
import { type WorkedReceipt, workReceipt } from "./workReceipt";
import { writeReceipt } from "./writeReceipt";

const change = async (
  write: PayslipWrite,
  asked: AskedReceipt,
  changesTo: (receipt: StoredReceipt) => Partial<StoredReceipt>,
): Promise<{ version: number; worked: WorkedReceipt }> => {
  const opened = await openReceipt(write, asked, "change");
  const changes = changesTo(opened.receipt);
  const worked = await workReceipt(write.db, { ...opened.receipt, ...changes });
  const version = await writeReceipt(write, opened, {
    ...{ ...changes, worked: worked.lines && JSON.stringify(worked.lines) },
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
  const written = JSON.stringify(checked(newsSchema, news));
  return changeTrue(write, asked, () => ({ news: written }));
};

export const saveAmounts = async (
  write: PayslipWrite,
  { amounts, ...asked }: AskedReceipt & { amounts: unknown },
): Promise<number> => {
  const written = JSON.stringify(checked(monthAmountsSchema, amounts));
  return changeTrue(write, asked, () => ({ amounts: written }));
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
