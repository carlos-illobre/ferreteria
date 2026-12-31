// The tables of the payslip module (ADR-0061 §3, ADR-0022 §6) against the database the app's migrator leaves.
import { expect, it } from "vitest";
import type { PayslipTables } from "@modules/payslip/server/tables";
import { columnKinds, type ColumnKinds } from "../columnKinds";

const written = { version: "integer", updated_at: "text", updated_by: "text" } as const;
const saved = { content: "text", saved_at: "text", saved_by: "text", version: "integer" } as const;

const expected: ColumnKinds<PayslipTables> = {
  payslip_business: {
    ...{
      id: "text",
      legal_name: "text",
      trade_name: "text null",
      tax_id: "text",
      address: "text",
      logo: "text null",
      first_month: "text null",
      payment_place: "text null",
    },
    ...written,
  },
  payslip_employee: {
    ...{ id: "text", business_id: "text", file: "text", name: "text", tax_id: "text" },
    ...{ started_on: "text", left_on: "text null", email: "text null", ...written },
  },
  payslip_setting: {
    ...{ owner_id: "text", setting: "text", from_month: "text", until_month: "text null", source: "text" },
    ...{ basis: "text null", ...saved },
  },
  payslip_scale: saved,
  payslip_receipt: {
    ...{ id: "text", employee_id: "text", business_id: "text", month: "text", kind: "text" },
    ...{ status: "text", replaces_id: "text null" },
    ...{ news: "text", amounts: "text", corrections: "text", worked: "text" },
    ...{ approved_at: "text null", approved_by: "text null", number: "integer null" },
    ...{ issued_on: "text null", issued_at: "text null", issued_by: "text null" },
    ...{ sheet: "text null", logo: "text null", pdf: "text null", signed_on: "text null" },
    ...{ voided_at: "text null", voided_by: "text null", void_reason: "text null", voided_pdf: "text null" },
    ...written,
  },
  payslip_phone: {
    ...{ id: "text", employee_id: "text", public_key: "text", counter: "integer", transports: "text" },
    ...{ linked_at: "text", linked_by: "text" },
  },
  payslip_link: {
    ...{ id: "text", receipt_id: "text", token_hash: "text", mail_id: "text null", made_at: "text" },
    ...{ expires_at: "text", opened_at: "text null", ended_at: "text null" },
  },
};

it("ADR-0022 §6: the tables of the receipts match the database the migrations leave", async () => {
  expect(await columnKinds(Object.keys(expected))).toEqual(expected);
});
