// RF-CF-23 RF-RS-45: a copy of production restored in preproduction arrives without the salary data, whoever looks there; production,
// restored, keeps it all.
import { readFileSync } from "node:fs";
import { expect, it } from "vitest";
import { broughtFrom, installedAs, prepare } from "./broughtFixtures";
import type { CopyBench } from "./copyFixtures";
import { copyWithPeople, created_at } from "./restoreAccessFixtures";
import { filesOf, openReady, readyFile } from "./restoreFixtures";

const written = { version: 1, updated_at: created_at, updated_by: "x" };
const saved = { version: 1, saved_at: created_at, saved_by: "x" };

const keepOne = async ({ db }: CopyBench): Promise<void> => {
  await db
    .insertInto("payslip_business")
    .values({
      ...{ id: "b", legal_name: "Comercio de Prueba S.R.L.", trade_name: null, tax_id: "30-00000001-5" },
      ...{
        address: "Calle Inventada 123",
        logo: null,
        payment_place: null,
        first_month: "2026-12",
        ...written,
      },
    })
    .execute();
  await db
    .insertInto("payslip_employee")
    .values({
      ...{ id: "e", business_id: "b", file: "001", name: "Ejemplo, Ana", tax_id: "27-00000001-4" },
      ...{ started_on: "2021-12-01", left_on: null, email: null, ...written },
    })
    .execute();
  await db
    .insertInto("payslip_receipt")
    .values({
      ...{ id: "r", employee_id: "e", business_id: "b", month: "2026-12", kind: "monthly", status: "draft" },
      ...{ replaces_id: null, news: "{}", amounts: "{}", corrections: "{}", worked: "{}" },
      ...{ approved_at: null, approved_by: null, number: null, issued_on: null, issued_at: null },
      ...{ issued_by: null, sheet: null, logo: null, pdf: null, signed_on: null },
      ...{ voided_at: null, voided_by: null, void_reason: null, voided_pdf: null, ...written },
    })
    .execute();
  await db
    .insertInto("payslip_setting")
    .values({
      ...{ owner_id: "e", setting: "category", from_month: "2026-12", until_month: null },
      ...{ content: '"salesB"', source: "", ...saved },
    })
    .execute();
  await db
    .insertInto("mail")
    .values({
      ...{ id: "m", use_id: "payslip", target_id: "r", to_address: "empleado1@ejemplo.com", subject: "x" },
      ...{ attachment_name: "x.pdf", asked_by: "x", asked_at: created_at, state: "sent" },
      ...{ failure: null, ended_at: created_at },
    })
    .execute();
  const phone = { id: "llave-del-celular", employee_id: "e", public_key: "k", counter: 0, transports: "[]" };
  await db
    .insertInto("payslip_phone")
    .values({ ...phone, linked_at: created_at, linked_by: "x" })
    .execute();
  await db
    .insertInto("payslip_link")
    .values({
      ...{ id: "l", receipt_id: "r", token_hash: "h", mail_id: "m", made_at: created_at },
      ...{ expires_at: created_at, opened_at: null, ended_at: null },
    })
    .execute();
  await db
    .insertInto("payslip_scale")
    .values({ content: "{}", ...saved })
    .execute();
};

const tables = [
  "mail",
  "payslip_receipt",
  "payslip_business",
  "payslip_employee",
  "payslip_setting",
  "payslip_scale",
  // In no copy at all (tableKinds): neither place gets them back.
  "payslip_phone",
  "payslip_link",
] as const;

const countsIn = async (bench: CopyBench): Promise<number[]> => {
  const ready = openReady(bench);
  const counts: number[] = [];
  for (const table of tables) counts.push((await ready.selectFrom(table).selectAll().execute()).length);
  await ready.destroy();
  return counts;
};

it("RF-CF-23 RF-RS-45: nothing of it in preproduction; everything in production", async () => {
  const live = await installedAs("produccion");
  await keepOne(live);
  await copyWithPeople(live);
  const file = await broughtFrom(live);
  const pre = await installedAs("preproduccion");
  expect((await prepare(pre, file)).status).toBe(0);
  expect(await countsIn(pre)).toEqual([0, 0, 0, 0, 0, 0, 0, 0]);
  expect((await prepare(live, file)).status).toBe(0);
  expect(await countsIn(live)).toEqual([1, 1, 1, 1, 1, 1, 0, 0]);
});

// What the database's files say, deleted rows included.
const isInFile = (bench: CopyBench, words: string): boolean =>
  filesOf(readyFile(bench)).some((file) => readFileSync(file).includes(words));

it("RF-CF-23 RF-RS-45: what was deleted is not left inside the file either: no name, no amount, no key", async () => {
  const live = await installedAs("produccion");
  await keepOne(live);
  const key = { user_id: "x", sign_in: "s", secret: "llave-inventada-de-prueba", created_at };
  await live.db
    .insertInto("offline_key")
    .values({ id: "k", ...key, last_done_at: null, closed_at: null })
    .execute();
  await copyWithPeople(live);
  const file = await broughtFrom(live);
  const pre = await installedAs("preproduccion");
  for (const bench of [pre, live]) expect((await prepare(bench, file)).status).toBe(0);
  for (const words of ["Ejemplo, Ana", "27-00000001-4", "salesB", "llave-inventada-de-prueba"]) {
    expect([words, isInFile(pre, words), isInFile(live, words)]).toEqual([words, false, true]);
  }
});
