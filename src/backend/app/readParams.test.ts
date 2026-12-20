// CU-02, RF-CF-04: a parameter keeps its catalogue value until Administración changes it.
import { describe, expect, it } from "vitest";
import { paramCatalog } from "@shared/admin/paramCatalog";
import { readParams } from "./readParams";
import { testApp } from "./testApp";

describe("readParams", () => {
  it.each([
    ["round", 10_000_000],
    ["step1", 1000],
    ["pay4", 100_000],
    ["belowCost", 0],
  ] as const)("RF-CF-04: unchanged, %s is its initial value in ten-thousandths (%i)", async (id, valueE4) => {
    const { db } = await testApp();
    expect((await readParams(db))[id]).toBe(valueE4);
  });

  it("RF-CF-04: every parameter of the catalogue has a value", async () => {
    const { db } = await testApp();
    expect(Object.keys(await readParams(db))).toEqual(Object.keys(paramCatalog));
  });

  it("CU-02: a value changed in Administración applies, the others stay", async () => {
    const { db } = await testApp();
    await db
      .insertInto("param")
      .values({ id: "late", value_e4: 50_000, updated_at: "2026-12-16T15:00:00.000Z" })
      .execute();
    const params = await readParams(db);
    expect([params.late, params.costUp]).toEqual([50_000, 150_000]);
  });

  it("RF-CF-04, ADR-0047 §9: a stored setting that is not a parameter (noticeDays) is not one of them", async () => {
    const { db } = await testApp();
    await db
      .insertInto("param")
      .values({ id: "noticeDays", value_e4: 30_000, updated_at: "2026-12-16T15:00:00.000Z" })
      .execute();
    expect(Object.keys(await readParams(db))).toEqual(Object.keys(paramCatalog));
  });
});
