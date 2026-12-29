// RNF-20, RF-VE-09: the index of the voided sales finds those of a day, and is left out of what asks for the ones not voided.
import { sql } from "kysely";
import { expect, it } from "vitest";
import { testApp } from "@backend/app/testApp";

it("RNF-20: only for the voided ones", async () => {
  const { db } = await testApp();
  const planOf = async (where: string): Promise<string> => {
    const plan = sql.raw<{ detail: string }>(`explain query plan select id from sale where ${where}`);
    return (await plan.execute(db)).rows.map(({ detail }) => detail).join();
  };
  expect(await planOf("voided_at > '2026-12-16' and voided_at <= '2026-12-17'")).toContain("sale_voided_at");
  expect(await planOf("voided_at is null and day >= '2026-12-01' and day <= '2026-12-31'")).toContain(
    "sale_day",
  );
});
