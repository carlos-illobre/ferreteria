// RF-AN-03 (ADR-0052 §2): the rows of «Venta anulada o devuelta», «Venta cargada desde el papel» and «Ya están las
// fotos para la prueba de IA» go; the other kinds' stay, and run again it changes nothing.
import type { Kysely } from "kysely";
import { describe, expect, it } from "vitest";
import { openDatabase } from "../dialect";
import { migrate } from "../migrate";
import { migrationFiles } from "../migrationFiles";
import type { Database } from "../schema";
import { up } from "./202612251000_anomalies_flowKindsGone";

const name = "202612251000_anomalies_flowKindsGone";
const before = Object.fromEntries(Object.entries(migrationFiles).filter(([file]) => file !== name));

const row = (type: string, key: string) => ({
  ...{ id: `${type}-${key}`, type, key: `${type}:${key}`, open_key: null, subject: "Algo", data: null },
  ...{ origin_id: null, user_id: null, created_at: "2026-12-20T13:00:00.000Z", day: "2026-12-20" },
  ...{ last_at: null, occurrences: null, closed_at: null, reviewed_at: null, reviewed_by: null },
  review_comment: null,
});

const typesIn = async (db: Kysely<Database>): Promise<string[]> =>
  (await db.selectFrom("anomaly").select("type").orderBy("type").execute()).map(({ type }) => type);

// As the server had it before: one row of each kind that goes, two of them reviewed, and one that stays.
const olderDatabase = async (): Promise<Kysely<Database>> => {
  const db = openDatabase(":memory:");
  await migrate(db, before);
  await db
    .insertInto("anomaly")
    .values([
      row("saleVoided", "s1"),
      { ...row("paperSale", "s2"), reviewed_at: "2026-12-21T10:00:00.000Z", review_comment: "Vista" },
      { ...row("aiExamples", "aiExamples"), closed_at: "2026-12-22T10:00:00.000Z" },
      row("cashDifference", "2026-12-20"),
    ])
    .execute();
  return db;
};

describe("anomalies_flowKindsGone", () => {
  it("RF-AN-03: the rows of the three kinds go, open, reviewed or closed; the other kinds' stay", async () => {
    const db = await olderDatabase();
    await migrate(db, migrationFiles);
    expect(await typesIn(db)).toEqual(["cashDifference"]);
  });

  it("RF-AN-03: run again, it changes nothing", async () => {
    const db = await olderDatabase();
    await migrate(db, migrationFiles);
    await up(db as unknown as Kysely<unknown>);
    expect(await typesIn(db)).toEqual(["cashDifference"]);
  });
});
