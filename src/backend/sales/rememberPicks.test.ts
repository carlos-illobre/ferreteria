// RF-VE-17 (CU-10): what a person picked for a text of the notebook is remembered for the next page, against the real server; and what
// never is.
import { afterEach, describe, expect, it, vi } from "vitest";
import * as readLikenessFile from "@shared/likeness/readLikeness";
import { readingLimits } from "@shared/reading/readingLimits";
import { change, pick, readOne, remembered, save } from "./notebookFixtures";
import { addCustomers, ids, testSales } from "./salesFixtures";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("what was picked last time (RF-VE-17)", () => {
  it("RF-VE-17: comes chosen, however it is written; picked again, it counts", async () => {
    const app = await testSales();
    await pick(app, ids.tape, "la azul de siempre 20 m");
    await pick(app, ids.tape, "LA AZUL DE SIEMPRE 20 mts");
    expect(await remembered(app)).toEqual([
      { text: "la azul de siempre 20000 length", product_id: ids.tape, times: 2, last_day: "2026-12-16" },
    ]);
    expect(await readOne(app, { product: "La  azul de siempre 20m" })).toMatchObject({
      ...{ productId: ids.tape, product: "Cinta aisladora 3M Temflex 1550 azul 20 m", match: "remembered" },
      ...{ options: [], noted: "La  azul de siempre 20m" },
    });
  });

  it("RF-VE-17: another letter is another text: what was picked for one never comes for the other", async () => {
    const app = await testSales();
    await change(app, ids.tape, { name: "Llave en T 10", presentation: null });
    await pick(app, ids.tape, "llave T 10");
    expect(await readOne(app, { product: "llave t 10" })).toMatchObject({ match: "remembered" });
    expect(await readOne(app, { product: "llave L 10" })).toMatchObject({ productId: null, match: null });
  });

  it("RF-VE-17: one that says something else than the text is the first to pick from, not chosen", async () => {
    const app = await testSales();
    await pick(app, ids.tape, "la azul 20 m");
    await change(app, ids.tape, { name: "Cinta aisladora azul 10 m", presentation: null });
    const line = await readOne(app, { product: "la azul 20 m" });
    expect(line).toMatchObject({ productId: null, match: null, options: [{ id: ids.tape }] });
  });

  it("RF-VE-17: another picked takes its place", async () => {
    const app = await testSales();
    await pick(app, ids.tape, "la de siempre");
    await pick(app, ids.tape, "la de siempre");
    await pick(app, ids.cable, "la de siempre");
    expect(await remembered(app)).toMatchObject([{ product_id: ids.cable, times: 1 }]);
  });

  it("RF-VE-17: one nobody touched teaches nothing, but one remembered and used again is not forgotten", async () => {
    const app = await testSales();
    await save(app, ids.silicone, { text: "silicona", isPicked: false });
    expect(await remembered(app)).toEqual([]);
    await pick(app, ids.tape, "la azul");
    await app.db.updateTable("paper_text").set({ last_day: "2026-01-01" }).execute();
    await save(app, ids.cable, { text: "la azul", isPicked: false });
    expect(await remembered(app)).toMatchObject([{ product_id: ids.tape, last_day: "2026-01-01" }]);
    await save(app, ids.tape, { text: "la azul", isPicked: false });
    expect(await remembered(app)).toMatchObject([{ product_id: ids.tape, times: 1, last_day: "2026-12-16" }]);
  });

  it("RF-CO-08 RF-VE-06: one linked to another is that one; one not for sale, none", async () => {
    const app = await testSales();
    await pick(app, ids.tape, "la azul");
    await change(app, ids.tape, { linked_product_id: ids.cable });
    expect(await readOne(app, { product: "la azul" })).toMatchObject({
      productId: ids.cable,
      match: "remembered",
    });
    await change(app, ids.cable, { status: "notForSale" });
    expect(await readOne(app, { product: "la azul" })).toMatchObject({ productId: null, match: null });
  });

  it("RF-VE-17: one its supplier discontinued is the first to pick from, not chosen", async () => {
    const app = await testSales();
    await pick(app, ids.tape, "silicona");
    await change(app, ids.tape, { status: "discontinued" });
    const line = await readOne(app, { product: "silicona" });
    expect(line).toMatchObject({ productId: null, match: null });
    expect(line.options.map(({ id, isDiscontinued }) => [id, isDiscontinued])).toEqual([
      [ids.tape, true],
      [ids.silicone, false],
    ]);
  });

  it.each([
    ["it names a customer", "cable Ruiz"],
    ["it could not be read whole", "cab?e celeste"],
    ["it only says a measure", "8x50"],
    ["it says nothing", "de la"],
  ])("RF-VE-17: %s: it is not remembered", async (_, text) => {
    const app = await testSales();
    await addCustomers(app);
    expect((await pick(app, ids.cable, text)).status).toBe(200);
    expect(await remembered(app)).toEqual([]);
  });

  it("RF-VE-17, RNF-30: a page's lines at most, with the customers read once and before writing", async () => {
    const app = await testSales();
    await addCustomers(app);
    const wasRead = vi.spyOn(readLikenessFile, "readLikeness");
    const lines = Array.from({ length: 60 }, (_, at) => ({
      ...{ productId: ids.tape, quantity: 1, price: 100 },
      noted: { text: `cinta azul ${at}${"abcd"[at % 4]}`, isPicked: true },
    }));
    const sale = { paymentMethod: "cash" as const, invoiceType: "B" as const, customerId: null };
    const sales = Array.from({ length: 4 }, (_, part) => ({
      ...sale,
      lines: lines.map((line) => ({
        ...line,
        noted: { ...line.noted, text: `${line.noted.text} p${part}` },
      })),
    }));
    const noted = sales.flatMap((one) => one.lines);
    expect(noted).toHaveLength(240);
    expect((await app.post("paper", { day: "2026-12-15", sales, reading: null })).status).toBe(200);
    expect(await remembered(app)).toHaveLength(readingLimits.lines);
    // Each customer's name once, not once for each pick.
    const names = (await app.db.selectFrom("customer").select("name").execute()).map(({ name }) => name);
    for (const name of names) expect(wasRead.mock.calls.filter(([text]) => text === name)).toHaveLength(1);
  });

  it("RF-VE-17: a word of the product that is also a customer's names nobody", async () => {
    const app = await testSales();
    await addCustomers(app);
    await app.db.updateTable("customer").set({ name: "Cinta Pérez" }).execute();
    await pick(app, ids.tape, "cinta azul");
    expect(await remembered(app)).toHaveLength(1);
  });

  it("RF-VE-17: a product read with who bought it is not sent back", async () => {
    const app = await testSales();
    const line = await readOne(app, { product: "silicona Marta", customer: "Marta G." });
    expect([line.product, line.noted]).toEqual(["silicona Marta", null]);
  });

  it("RF-VE-17: sales that are not saved teach nothing", async () => {
    const app = await testSales();
    expect((await pick(app, "none", "la azul")).status).toBe(404);
    expect(await remembered(app)).toEqual([]);
  });
});
