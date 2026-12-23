// What Inventario leaves in the audit (RF-AU-05; ADR-0050 §1 and §3): a count, with the stock before and after.
import { describe, expect, it } from "vitest";
import { shownEntries } from "@backend/app/shownEntryFixtures";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import { ids } from "./countFixtures";

describe("Inventario in the audit", () => {
  it("RF-AU-05, RF-IN-02: a first count names its product, with its stock before and after, now counted", async () => {
    const app = await seededApp();
    const { name } = await app.db
      .selectFrom("product")
      .select("name")
      .where("id", "=", ids.tape)
      .executeTakeFirstOrThrow();
    await app.request("/api/count/save", postJson({ productId: ids.tape, quantity: 4 }));
    expect(await shownEntries(app.db)).toMatchObject([
      {
        type: "count.saved",
        text: `Contó ${name}`,
        group: "Inventario",
        changes: [
          {
            table: "product",
            kind: "update",
            fields: { stock_milli: [0, 4000], is_counted: [0, 1] },
          },
        ],
        targets: [{ kind: "product", id: ids.tape, name }],
      },
    ]);
  });
});
