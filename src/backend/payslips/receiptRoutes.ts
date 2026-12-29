// The receipts of Recibos de sueldo (CU-26, RF-RS-13, RF-RS-25 to RF-RS-31, RF-RS-43 to RF-RS-46, RF-RS-48; ADR-0061 §4, §7): the payslip
// module's operations, each in one transaction and with the permission of whoever does it. Issuing and voiding ask to confirm.
import { type Context, Hono } from "hono";
import type * as v from "valibot";
import { allow } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import { audit, auditSummary } from "@backend/app/audit";
import { businessDay } from "@backend/app/businessDay";
import { newId } from "@backend/app/newId";
import { approveReceipt } from "@modules/payslip/server/approveReceipt";
import { correctLine, recalculate, saveAmounts, saveNews } from "@modules/payslip/server/changeReceipt";
import { deleteEmployee } from "@modules/payslip/server/deleteEmployee";
import { issueReceipt } from "@modules/payslip/server/issueReceipt";
import { markSigned, voidReceipt } from "@modules/payslip/server/issuedReceipt";
import { makeReceipts } from "@modules/payslip/server/makeReceipts";
import { backToDraft, deleteDraft, sendToReview } from "@modules/payslip/server/moveReceipt";
import type { PayslipWrite } from "@modules/payslip/server/payslipWrite";
import { readReceiptPdf } from "@modules/payslip/server/readReceiptPdf";
import { validBody } from "@modules/request-guard/server/validBody";
import {
  correctLineSchema,
  issueReceiptSchema,
  makeReceiptsSchema,
  mailReceiptSchema,
  markSignedSchema,
  refSchema,
  saveAmountsSchema,
  saveNewsSchema,
  voidReceiptSchema,
} from "@shared/payslips/schemas";
import type { ReceiptRef } from "@shared/payslips/types";
import { mailUses } from "@shared/mail/mailUses";
import { closeUnissued } from "./closeUnissued";
import { mailReceipt } from "./receiptMails";
import { receiptData, receiptsData } from "./payslipScreens";
import { payslipDb, payslipWrite } from "./payslipWrite";

const receipt = { edits: ["payslip_receipt"] };
const dayOf = (c: Context<AppEnv>): { today: string } => ({ today: businessDay(c.var.clock()) });

type Asked = v.GenericSchema<unknown, ReceiptRef>;
// A step that takes what was sent and answers the receipt's new version.
const step =
  <S extends Asked>(
    schema: S,
    operation: (write: PayslipWrite, asked: v.InferOutput<S>, day: { today: string }) => Promise<number>,
  ) =>
  async (c: Context<AppEnv>): Promise<Response> => {
    const asked = await validBody(c, schema);
    const version = await closeUnissued(c, asked.id, () =>
      payslipWrite(c, (write) => operation(write, asked, dayOf(c))),
    );
    return c.json({ id: asked.id, version });
  };
const removal =
  (operation: (write: PayslipWrite, asked: ReceiptRef) => Promise<void>) =>
  async (c: Context<AppEnv>): Promise<Response> => {
    const asked = await validBody(c, refSchema);
    await payslipWrite(c, (write) => operation(write, asked));
    return c.json({ id: asked.id });
  };

export const receiptRoutes = new Hono<AppEnv>()
  .get("/receipts", allow("payroll.review"), async (c) => c.json(await receiptsData(c)))
  .get("/receipt/:id", allow("payroll.review"), async (c) => c.json(await receiptData(c, c.req.param("id"))))
  .get("/receipt/:id/pdf", allow("payroll.review"), async (c) => {
    const pdf = await readReceiptPdf(payslipDb(c), c.req.param("id"), { now: c.var.clock().toISOString() });
    return c.body(new Uint8Array(pdf), 200, { "Content-Type": "application/pdf" });
  })
  .post("/receipts/make", allow("payroll.manage"), audit("payslips.receiptsMade", receipt), async (c) => {
    const asked = await validBody(c, makeReceiptsSchema);
    const making = { ...dayOf(c), newId: () => newId(c.var.clock()) };
    return c.json({ ids: await payslipWrite(c, (write) => makeReceipts(write, asked, making)) });
  })
  .post(
    "/receipt/news",
    allow("payroll.manage"),
    audit("payslips.receiptPrepared", receipt),
    step(saveNewsSchema, saveNews),
  )
  .post(
    "/receipt/amounts",
    allow("payroll.review"),
    audit("payslips.amountsSaved", receipt),
    step(saveAmountsSchema, saveAmounts),
  )
  .post(
    "/receipt/correct",
    allow("payroll.review"),
    audit("payslips.lineCorrected", receipt),
    step(correctLineSchema, correctLine),
  )
  .post(
    "/receipt/recalculate",
    allow("payroll.review"),
    audit("payslips.receiptPrepared", receipt),
    step(refSchema, recalculate),
  )
  .post(
    "/receipt/review",
    allow("payroll.manage"),
    audit("payslips.receiptPrepared", receipt),
    step(refSchema, sendToReview),
  )
  .post(
    "/receipt/draft",
    allow("payroll.manage"),
    audit("payslips.receiptPrepared", receipt),
    step(refSchema, backToDraft),
  )
  .post(
    "/receipt/approve",
    allow("payroll.review"),
    audit("payslips.receiptApproved", receipt),
    step(refSchema, approveReceipt),
  )
  .post(
    "/receipt/issue",
    allow("payroll.issue"),
    audit("payslips.receiptIssued", receipt),
    step(issueReceiptSchema, issueReceipt),
  )
  .post(
    "/receipt/sign",
    allow("payroll.manage"),
    audit("payslips.receiptSigned", receipt),
    step(markSignedSchema, (write, asked, day) => {
      if (asked.signedOn === null) auditSummary({ type: "payslips.signatureRemoved" });
      return markSigned(write, asked, day);
    }),
  )
  .post(
    "/receipt/mail",
    allow(mailUses.payslip.permission),
    audit("payslips.receiptMailed", { edits: ["mail"] }),
    async (c) => c.json(await mailReceipt(c, await validBody(c, mailReceiptSchema))),
  )
  .post(
    "/receipt/void",
    allow("payroll.issue"),
    audit("payslips.receiptVoided", receipt),
    step(voidReceiptSchema, voidReceipt),
  )
  .post(
    "/receipt/delete",
    allow("payroll.manage"),
    audit("payslips.draftDeleted", receipt),
    removal(deleteDraft),
  )
  .post(
    "/employee/delete",
    allow("payroll.manage"),
    audit("payslips.employeeDeleted", { edits: ["payslip_employee", "payslip_setting", "payslip_receipt"] }),
    removal(deleteEmployee),
  );
