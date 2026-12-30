// RF-RS-67 RF-RS-46 ADR-0063: the phones of an employee, for who may issue and confirms it: the QR that links one, and taking one off.
import { Hono } from "hono";
import { allow } from "@backend/app/access";
import type { AppEnv } from "@backend/app/appEnv";
import { audit } from "@backend/app/audit";
import { removePhone } from "@modules/payslip/server/removePhone";
import { validBody } from "@modules/request-guard/server/validBody";
import { linkPhoneSchema, unlinkPhoneSchema } from "@shared/payslips/schemas";
import { linkPhone } from "./linkPhone";
import { payslipWrite } from "./payslipWrite";

export const phoneRoutes = new Hono<AppEnv>()
  .post("/phone/new", allow("payroll.issue"), async (c) =>
    c.json(await linkPhone.newPhoneCode(c, (await validBody(c, linkPhoneSchema)).employeeId)),
  )
  .post(
    "/phone/unlink",
    allow("payroll.issue"),
    audit("payslips.phoneUnlinked", { edits: ["payslip_phone"] }),
    async (c) => {
      const { employeeId, phoneId } = await validBody(c, unlinkPhoneSchema);
      await payslipWrite(c, (write) => removePhone(write, { id: phoneId, employeeId }));
      return c.json({ id: phoneId });
    },
  );
