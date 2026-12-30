// The page of an employee's receipts, without a session (CU-26, RF-RS-67 to RF-RS-70, ADR-0063): linking the phone with the QR of the counter, and opening one receipt with the link of its mail and the phone's
// fingerprint. Neither lets anybody into Ferrebress. Every request goes through receiptPageGuard.
import { Hono } from "hono";
import { audit } from "@backend/app/audit";
import type { AppEnv } from "@backend/app/appEnv";
import { validBody } from "@modules/request-guard/server/validBody";
import { openLinkSchema, readPhoneCodeSchema, savePhoneSchema } from "@shared/payslips/schemas";
import { linkPhone } from "./linkPhone";
import { openReceiptLink } from "./openReceiptLink";
import { receiptPageGuard } from "./receiptPageGuard";

export const publicRoutes = new Hono<AppEnv>()
  .post("/page/phone/read", receiptPageGuard, async (c) =>
    c.json(await linkPhone.readPhoneCode(c, (await validBody(c, readPhoneCodeSchema)).code)),
  )
  .post(
    "/page/phone/save",
    audit("payslips.phoneLinked", { edits: ["payslip_phone"] }),
    receiptPageGuard,
    async (c) => c.json(await linkPhone.savePhone(c, await validBody(c, savePhoneSchema))),
  )
  .post("/page/challenge", receiptPageGuard, async (c) => c.json(await openReceiptLink.newChallenge(c)))
  .post("/page/open", receiptPageGuard, async (c) =>
    openReceiptLink.open(c, await validBody(c, openLinkSchema)),
  );
