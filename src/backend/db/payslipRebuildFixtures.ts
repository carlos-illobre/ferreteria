// Tests only (RF-RS-09, migration 202612311400): the payslips' tables filled with data of every kind: two businesses, people who left and who
// did not, receipts voided twice and replaced, of another business, and in every state.
import type { Kysely } from "kysely";
import { migrationFiles } from "./migrationFiles";
import type { Database } from "./schema";

const name = "202612311400_payslip_hiredAgain";
export const before = Object.fromEntries(Object.entries(migrationFiles).filter(([file]) => file !== name));
const at = "2026-12-20T12:00:00.000Z";
const written = { version: 3, updated_at: at, updated_by: "u1" };

const empties = {
  ...{ replaces_id: null, news: "{}", amounts: "{}", corrections: "{}", worked: "{}", approved_at: null },
  ...{ approved_by: null, number: null, issued_on: null, issued_at: null, issued_by: null, sheet: null },
  ...{ logo: null, pdf: null, signed_on: null, voided_at: null, voided_by: null, void_reason: null },
  ...{ voided_pdf: null, kind: "monthly", ...written },
};

const issued = {
  ...{ status: "issued", approved_at: at, approved_by: "u1", issued_on: "2027-01-04", issued_at: at },
  ...{ issued_by: "u1", sheet: '{"a":"ñ"}', logo: "bG8=" },
};
const voided = {
  ...{ ...issued, status: "voided", voided_at: at, voided_by: "u2" },
  ...{ void_reason: "Prueba 'x'", voided_pdf: "dg==" },
};

const business = (id: string, n: number) => ({
  ...{ id, legal_name: `Comercio ${id}`, trade_name: null, tax_id: `30-0000000${n}-5`, address: "Calle 1" },
  ...{ logo: null, first_month: n ? "2027-03" : "2026-12", payment_place: "Banco «Ñandú»", ...written },
});

const placeOf = (n: number): { business_id: string; other: string } =>
  n % 2 ? { business_id: "shop", other: "other" } : { business_id: "other", other: "shop" };
const personOf = (n: number): string => `e${(n * 7) % 40}`;

const employee = (n: number) => ({
  ...{ id: personOf(n), business_id: placeOf(n).business_id, file: `00${n}`, name: `Ejemplo ñ'"\n${n}` },
  ...{ tax_id: `27-${n}-4`, started_on: "2021-12-01", left_on: n % 5 ? null : "2027-01-31" },
  ...{ email: n % 3 ? `e${n}@ejemplo.com` : null, ...written, version: n + 1 },
});

// Ids go backwards, so what replaces comes before what it replaces.
const receipts = (n: number): object[] => {
  const { business_id, other } = placeOf(n);
  const own = { ...empties, employee_id: personOf(n), business_id, month: "2026-12" };
  const pdf = "cGRm".repeat(1000 + n);
  return [
    { ...own, ...voided, pdf, id: `z${n}`, number: n * 5 + 1 },
    { ...own, ...voided, pdf, id: `m${n}`, replaces_id: `z${n}`, number: n * 5 + 2 },
    { ...own, ...issued, pdf, id: `a${n}`, replaces_id: `m${n}`, number: n * 5 + 3, signed_on: "2027-01-05" },
    { ...own, id: `d${n}`, month: "2027-01", status: ["draft", "review", "approved"][n % 3] },
    { ...own, ...voided, pdf, id: `x${n}`, business_id: other, month: "2026-11", number: 1000 + n },
  ];
};

const phone = (n: number) => ({
  ...{ id: `p${n}`, employee_id: personOf(n), public_key: "k", counter: n, transports: "[]" },
  ...{ linked_at: at, linked_by: "u1" },
});
const links = (n: number) =>
  ["a", "z"].map((kind) => ({
    ...{ id: `${kind}l${n}`, receipt_id: `${kind}${n}`, token_hash: `h${kind}${n}`, made_at: at },
    ...{ mail_id: n % 2 ? null : "m", expires_at: at, opened_at: n % 3 ? null : at, ended_at: null },
  }));

export const fill = async (db: Kysely<Database>): Promise<void> => {
  await db
    .insertInto("payslip_business")
    .values([business("shop", 0), business("other", 1)])
    .execute();
  for (let n = 0; n < 40; n += 1) {
    await db.insertInto("payslip_employee").values(employee(n)).execute();
    await db
      .insertInto("payslip_receipt")
      .values(receipts(n) as never)
      .execute();
    await db.insertInto("payslip_phone").values(phone(n)).execute();
    await db.insertInto("payslip_link").values(links(n)).execute();
  }
};
