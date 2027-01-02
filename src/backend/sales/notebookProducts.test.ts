// RF-VE-16, ADR-0034 §4 (CU-10): the products like a notebook page's lines, against the real server.
import { afterEach, describe, expect, it, vi } from "vitest";
import { change, pick, read, readOne } from "./notebookFixtures";
import { ids, type SalesApp, testSales } from "./salesFixtures";

afterEach(() => {
  vi.restoreAllMocks();
});

// A second silicone, white, that nobody bought.
const addWhite = async (app: SalesApp): Promise<void> => {
  const one = await app.db
    .selectFrom("product")
    .selectAll()
    .where("id", "=", ids.silicone)
    .executeTakeFirstOrThrow();
  const name = "Silicona acética Fixnova A300 280 ml blanca";
  await app.db
    .insertInto("product")
    .values({ ...one, id: "white", code: "white", name, brand: null })
    .execute();
};

describe("several products alike (RF-VE-16)", () => {
  it("RF-VE-16: none is chosen; each with its brand, supplier and price at its last markup", async () => {
    const app = await testSales();
    await addWhite(app);
    await change(app, ids.silicone, { last_markup_e2: 100_00 });
    const line = await readOne(app, { product: "silicona acetica" });
    expect(line).toMatchObject({ productId: null, product: "silicona acetica", match: null });
    const [silicone, white] = line.options;
    // 3.180,50 + 21 % + 100 %.
    expect(silicone).toMatchObject({
      id: ids.silicone,
      brand: "Fixnova",
      supplier: "IXNOVA",
      isDiscontinued: false,
    });
    expect(silicone?.price).toBeCloseTo(7696.81, 2);
    expect(white).toMatchObject({ id: "white", brand: "", price: null });
  });

  it("RF-VE-16: the one whose price is the noted one goes first, then the one that sells most", async () => {
    const app = await testSales();
    await addWhite(app);
    await change(app, "white", { list_price_e4: 1000_0000, last_markup_e2: 80_00 });
    await pick(app, ids.silicone, "x");
    await app.db.updateTable("sale").set({ day: "2026-12-10" }).execute();
    const [bySales, byPrice] = await read(
      app,
      { product: "silicona acetica" },
      // 1.000 + 21 % + 80 %, its last markup and none of the shop's.
      { product: "silicona acetica", price: 2178 },
    );
    expect(bySales?.options.map(({ id }) => id)).toEqual([ids.silicone, "white"]);
    expect(byPrice?.options.map(({ id }) => id)).toEqual(["white", ids.silicone]);
  });

  it("RF-VE-06: one that is not for sale is not there", async () => {
    const app = await testSales();
    await addWhite(app);
    await change(app, "white", { status: "notForSale" });
    expect(await readOne(app, { product: "silicona" })).toMatchObject({
      productId: ids.silicone,
      match: "likely",
    });
  });
});
