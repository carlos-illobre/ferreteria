// RF-VE-19: each sale keeps who charged it, here or without internet, also when somebody else decides to record it; one from
// paper, who loaded it, which is not who sold; and whoever sees the sales sees the name.
import { describe, expect, it } from "vitest";
import {
  charge,
  loadPaper,
  names,
  other,
  recordAnyway,
  sendKept,
  shownSale,
  twoSellers,
  whoOf,
} from "./whoSoldFixtures";
import { ids } from "./sellFixtures";

const kept = "019413f0-0000-7000-8000-0000000000a1";

describe("who charged it", () => {
  it("RF-VE-19: in Vender, each one their own", async () => {
    const { ana, beto } = await twoSellers();
    const [first, second] = [await charge(ana), await charge(beto)];
    expect(await shownSale(ana, first)).toMatchObject({
      seller: { id: ana.userId, name: names.ana },
      loadedBy: null,
    });
    expect(await shownSale(ana, second)).toMatchObject({ seller: { id: other, name: names.beto } });
  });

  it("RF-VE-19: without internet, whoever charged it then", async () => {
    const { ana, beto } = await twoSellers();
    await sendKept(beto, kept);
    expect(await shownSale(ana, kept)).toMatchObject({ seller: { id: other, name: names.beto } });
  });

  it("RF-VE-19, RF-SC-16: «Registrar igual», whoever made it and not who decides", async () => {
    const { ana, beto } = await twoSellers();
    await ana.db.updateTable("product").set({ status: "notForSale" }).where("id", "=", ids.wrench).execute();
    await sendKept(beto, kept);
    expect(await shownSale(ana, kept)).toBeUndefined();
    await recordAnyway(ana);
    expect(await shownSale(ana, kept)).toMatchObject({ seller: { id: other, name: names.beto } });
  });

  it("RF-VE-19, RF-VE-05: on paper, who loaded it, and nobody as who sold", async () => {
    const { ana, beto } = await twoSellers();
    const id = await loadPaper(beto);
    expect(await shownSale(ana, id)).toMatchObject({ seller: null, loadedBy: names.beto });
    expect(await whoOf(ana, id)).toEqual({ charged_by: null, loaded_by: other });
  });
});

describe("the name", () => {
  it("RF-VE-19, ADR-0023 §6: of an account taken away, it stays", async () => {
    const { ana, beto } = await twoSellers();
    const id = await charge(beto);
    const removed = { removed_at: "2026-12-16T15:30:00.000Z" };
    await ana.db.updateTable("authorized_user").set(removed).where("id", "=", other).execute();
    expect(await shownSale(ana, id)).toMatchObject({ seller: { name: names.beto } });
  });

  it("RF-US-28: never the email", async () => {
    const { ana, beto } = await twoSellers();
    const ids = [await charge(beto), await loadPaper(beto)];
    await ana.db.updateTable("authorized_user").set({ name: "beto@ejemplo.com" }).execute();
    for (const id of ids) expect(JSON.stringify(await shownSale(ana, id))).not.toContain("@");
  });

  it("ADR-0021 §3: one written by the version before says nothing", async () => {
    const { ana } = await twoSellers();
    const at = "2026-12-16T14:00:00.000Z";
    await ana.db
      .insertInto("sale")
      .values({
        ...{ id: "old", sold_at: at, day: "2026-12-16", is_paper: 0, payment_method: "cash" },
        ...{ invoice_type: "B", surcharge_e2: 0, total_cents: 500_000, created_at: at },
      })
      .execute();
    expect(await shownSale(ana, "old")).toMatchObject({ seller: null, loadedBy: null, total: 5000 });
  });
});
