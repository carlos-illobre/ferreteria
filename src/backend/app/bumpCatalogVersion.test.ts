// ADR-0029 §2: a changed product row carries a new catalog version, so devices fetch only what changed.
import { describe, expect, it } from "vitest";
import { seed } from "@backend/db/seed/common";
import { commonIds } from "@backend/db/seed/commonIds";
import { bumpCatalogVersion } from "./bumpCatalogVersion";
import { testApp } from "./testApp";

describe("bumpCatalogVersion", () => {
  it("ADR-0029 §2: the counter goes up and only the changed rows take the new version", async () => {
    const { db } = await testApp();
    await seed(db, new Date("2026-12-16T15:00:00.000Z"));
    const { wrench: changed, tape: other } = commonIds.products;
    const version = await db.transaction().execute((trx) => bumpCatalogVersion(trx, [changed]));
    const versions = await db
      .selectFrom("product")
      .select(["id", "catalog_version"])
      .where("id", "in", [changed, other])
      .execute();
    expect(version).toBe(2);
    expect(Object.fromEntries(versions.map((row) => [row.id, row.catalog_version]))).toEqual({
      [changed]: 2,
      [other]: 1,
    });
  });
});
