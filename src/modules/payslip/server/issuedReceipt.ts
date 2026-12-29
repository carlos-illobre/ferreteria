// RF-RS-31 RF-RS-44: the only two things written on an issued receipt: that its paper came back signed, and that it is void. They answer the
// new version.
import * as v from "valibot";
import { daySchema } from "../shared/amountSchemas";
import { reasonSchema } from "../shared/receiptSchemas";
import { checked } from "./checked";
import { type AskedReceipt, openReceipt } from "./openReceipt";
import { payslipRefusals } from "./payslipRefusals";
import type { PayslipSheet } from "./payslipSheet";
import type { PayslipWrite } from "./payslipWrite";
import { bothCopies, pdfOf } from "./printReceipt";
import { writeReceipt } from "./writeReceipt";

// signedOn: between the day it was issued and today; null takes the mark off.
export const markSigned = async (
  write: PayslipWrite,
  { signedOn: given, ...asked }: AskedReceipt & { signedOn: unknown },
  { today }: { today: string },
): Promise<number> => {
  const signedOn = checked(v.nullable(daySchema), given);
  const opened = await openReceipt(write, asked, "sign");
  const isIn = signedOn === null || (signedOn >= String(opened.receipt.issued_on) && signedOn <= today);
  if (!isIn) throw payslipRefusals.dayOut();
  return writeReceipt(write, opened, { signed_on: signedOn });
};

// It keeps its number and its picture; its PDF says «Anulado» across, drawn from that picture.
export const voidReceipt = async (
  write: PayslipWrite,
  { reason: given, ...asked }: AskedReceipt & { reason: unknown },
): Promise<number> => {
  const reason = checked(reasonSchema, given);
  const opened = await openReceipt(write, asked, "void");
  const { sheet, logo } = opened.receipt;
  const print = { copies: bothCopies, stamp: "Anulado", now: write.now };
  const pdf = await pdfOf(JSON.parse(String(sheet)) as PayslipSheet, logo, print);
  return writeReceipt(write, opened, {
    ...{ voided_at: write.now, voided_by: write.userId, void_reason: reason },
    voided_pdf: pdf.toString("base64"),
  });
};
