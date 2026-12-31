// RF-RS-09: the employees' table made again over one with rows, as the server had it: not one row nor one rule is lost, but that a
// CUIL is once in each business.
import type { Kysely } from "kysely";
import { expect, it } from "vitest";
import { openDatabase } from "./dialect";
import { migrate } from "./migrate";
import { migrationFiles } from "./migrationFiles";
import type { Database } from "./schema";

const name = "202612311400_payslip_hiredAgain";
const before = Object.fromEntries(Object.entries(migrationFiles).filter(([file]) => file !== name));
const at = "2026-12-20T12:00:00.000Z";
const written = { version: 3, updated_at: at, updated_by: "u1" };
const person = {
  ...{ id: "ana", business_id: "shop", file: "001", name: "Ejemplo, Ana", tax_id: "27-00000001-4" },
  ...{ started_on: "2021-12-01", left_on: null, email: "empleado1@ejemplo.com", ...written },
};
const issued = {
  ...{
    id: "r1",
    employee_id: "ana",
    business_id: "shop",
    month: "2026-12",
    kind: "monthly",
    status: "issued",
  },
  ...{ replaces_id: null, news: "{}", amounts: "{}", corrections: "{}", worked: '{"lines":[]}' },
  ...{
    approved_at: at,
    approved_by: "u1",
    number: 7,
    issued_on: "2027-01-04",
    issued_at: at,
    issued_by: "u1",
  },
  ...{ sheet: "{}", logo: "bG9nbw==", pdf: "cGRm", signed_on: null, voided_at: null, voided_by: null },
  ...{ void_reason: null, voided_pdf: null, ...written },
};
const voided = { ...issued, id: "r0", status: "voided", number: 6, void_reason: "Prueba" };

const fill = async (db: Kysely<Database>): Promise<void> => {
  const shop = {
    id: "shop",
    legal_name: "Comercio de Prueba S.R.L.",
    trade_name: null,
    tax_id: "30-00000001-5",
  };
  await db
    .insertInto("payslip_business")
    .values({
      ...shop,
      address: "Calle Inventada 123",
      logo: null,
      first_month: null,
      payment_place: null,
      ...written,
    })
    .execute();
  await db.insertInto("payslip_employee").values(person).execute();
  await db
    .insertInto("payslip_receipt")
    .values([voided, { ...issued, replaces_id: "r0" }] as never)
    .execute();
  const phone = { id: "p1", employee_id: "ana", public_key: "a2V5", counter: 2, transports: "[]" };
  await db
    .insertInto("payslip_phone")
    .values({ ...phone, linked_at: at, linked_by: "u1" })
    .execute();
  const link = { id: "l1", receipt_id: "r1", token_hash: "hash", mail_id: null, made_at: at, expires_at: at };
  await db
    .insertInto("payslip_link")
    .values({ ...link, opened_at: null, ended_at: null })
    .execute();
};

const tables = [
  "payslip_business",
  "payslip_employee",
  "payslip_receipt",
  "payslip_phone",
  "payslip_link",
] as const;
const everything = (db: Kysely<Database>): Promise<unknown[][]> =>
  Promise.all(tables.map((table) => db.selectFrom(table).selectAll().orderBy("id").execute()));

it("RF-RS-09: every row is as it was, the same rules hold, and the CUIL may be twice", async () => {
  const db = openDatabase(":memory:");
  await migrate(db, before);
  await fill(db);
  const old = await everything(db);
  await expect(
    db
      .insertInto("payslip_employee")
      .values({ ...person, id: "again" })
      .execute(),
  ).rejects.toThrow();
  await migrate(db, migrationFiles);
  expect(await everything(db)).toEqual(old);
  await db
    .insertInto("payslip_employee")
    .values({ ...person, id: "again" })
    .execute();
  const add = (changes: object): Promise<unknown> =>
    db
      .insertInto("payslip_receipt")
      .values({ ...issued, id: "r2", number: 8, ...changes } as never)
      .execute();
  // One that counts of an employee and a month, a number once, and nobody who is not there.
  await expect(add({})).rejects.toThrow(/UNIQUE/);
  await expect(add({ month: "2027-01", number: 7 })).rejects.toThrow(/UNIQUE/);
  await expect(add({ month: "2027-01", employee_id: "nobody" })).rejects.toThrow(/FOREIGN KEY/);
  await expect(db.deleteFrom("payslip_employee").where("id", "=", "ana").execute()).rejects.toThrow(
    /FOREIGN/,
  );
  await expect(db.deleteFrom("payslip_receipt").where("id", "=", "r1").execute()).rejects.toThrow(/FOREIGN/);
  await add({ month: "2027-01", employee_id: "again" });
});
