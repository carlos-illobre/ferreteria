// RF-PR-16, RF-LP-06, ADR-0065, ADR-0039 §2: the VAT rate of a product at an instant, after lists that say its rate or leave it to
// Administración and changes of that one: it is the one the product had in its row then. Stories of 40 steps, with fixed seeds.
import { expect, it } from "vitest";
import { seededApp } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import { vatRateAt } from "@backend/app/vatRateAt";
import { commonIds } from "@backend/db/seed/commonIds";
import { changeGeneralVat } from "./changeGeneralVat";

const id = commonIds.products.wrench;
const supplier_id = commonIds.suppliers.erpa;
const rates = [2100, 1050, 2700];

const rowOf = ({ db }: TestApp) =>
  db
    .selectFrom("product")
    .select(["vat_rate_e2", "is_vat_general"])
    .where("id", "=", id)
    .executeTakeFirstOrThrow();

// As an import does (applyList, saveImport).
const list = async (app: TestApp, at: string, next: { rate: number; isGeneral: 0 | 1 }): Promise<void> => {
  const before = await rowOf(app);
  await app.db
    .insertInto("list_import")
    .values({
      ...{ id: at, supplier_id, file_name: "Lista.xlsx", imported_at: at, day: at.slice(0, 10) },
      ...{ product_count: 1, new_count: 0, up_count: 0, down_count: 0, gone_count: 0, unread_count: 0 },
      ...{ average_change_e2: 0, is_with_vat: 0 },
    })
    .execute();
  if (before.vat_rate_e2 === next.rate && before.is_vat_general === next.isGeneral) return;
  await app.db
    .insertInto("vat_rate_change")
    .values({
      ...{ import_id: at, product_id: id, before_e2: before.vat_rate_e2 },
      was_vat_general: before.is_vat_general,
    })
    .execute();
  const now = { vat_rate_e2: next.rate, is_vat_general: next.isGeneral };
  await app.db.updateTable("product").set(now).where("id", "=", id).execute();
};

// As saving the parameter does; the same rate is no change.
const administration = async (
  app: TestApp,
  at: string,
  [beforeE2, nowE2]: [number, number],
): Promise<void> => {
  if (beforeE2 === nowE2) return;
  const given = { beforeE2, nowE2, changedAt: at };
  await app.db.transaction().execute((trx) => changeGeneralVat(trx, given));
};

const rollFrom = (story: number): ((n: number) => number) => {
  let seed = story * 7919;
  return (n) => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return Math.floor((seed / 2147483648) * n);
  };
};

const storyOf = async (app: TestApp, roll: (n: number) => number): Promise<[at: string, rate: number][]> => {
  const seen: [string, number][] = [];
  let general = 2100;
  for (let step = 0; step < 40; step += 1) {
    const now = Date.parse("2026-12-16T15:00:00.000Z") + step * 60_000;
    const at = new Date(now).toISOString();
    const rate = rates[roll(3)] as number;
    const change = roll(3);
    if (change === 0) await list(app, at, { rate, isGeneral: 0 });
    if (change === 1) await list(app, at, { rate: general, isGeneral: 1 });
    if (change === 2) {
      await administration(app, at, [general, rate]);
      general = rate;
    }
    seen.push([new Date(now + 30_000).toISOString(), (await rowOf(app)).vat_rate_e2]);
  }
  return seen;
};

it.each([1, 2, 3, 4, 5, 6])("ADR-0065: story %i", async (story) => {
  const app = await seededApp();
  for (const [at, rate] of await storyOf(app, rollFrom(story))) {
    const found = await app.db
      .selectFrom("product")
      .select((eb) => vatRateAt(eb.val(at)).as("rate"))
      .where("product.id", "=", id)
      .executeTakeFirstOrThrow();
    expect([at, found.rate]).toEqual([at, rate]);
  }
});
