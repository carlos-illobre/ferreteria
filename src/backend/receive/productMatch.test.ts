// Linking a line read to a product of its supplier without AI (ADR-0034 §4, RF-CO-02, RF-CO-08, RF-CO-10).
import { describe, expect, it } from "vitest";
import { likenessOf } from "@backend/app/likenessOf";
import { productMatch, type SupplierProduct } from "./productMatch";

const product = (id: string, name: string, more: Partial<SupplierProduct> = {}): SupplierProduct => ({
  ...{ id, code: null, name, brand: null, presentation: null, isDiscontinued: false },
  ...{ searchText: name.toLowerCase(), unitsPerPack: null, soldBy: {}, barcodes: [] },
  ...more,
});

const products = [
  product("wrench6", 'Llave ajustable profesional 6" serie 700', {
    code: "PZA AJ P6",
    brand: "Bulit",
    barcodes: ["7798456777991"],
  }),
  product("wrench8", 'Llave ajustable profesional 8" serie 700', { brand: "Bulit" }),
  product("blue", "Cinta aisladora 1550 azul 20 m"),
  product("black", "Cinta aisladora 1550 negra 20 m"),
  product("valve", "Llave de paso 1/2"),
  product("screw40", "Tornillo fix 8x40"),
  product("screw50", "Tornillo fix 8x50"),
  product("screw60", "Tornillo fix 8x60"),
  product("old", "Martillo galponero 25 mm", { isDiscontinued: true }),
];

const match = async (text: string, asked: { code?: string | null; ordered?: string[] } = {}) => {
  const facts = { products, index: await likenessOf(products), ordered: new Set(asked.ordered) };
  const { product: found, isGuess, options } = productMatch(facts, { code: asked.code ?? null, text });
  return { id: found?.id ?? null, isGuess, options: options.map(({ id }) => id).sort() };
};
const sure = (id: string) => ({ id, isGuess: false, options: [] });

describe("productMatch", () => {
  it.each([
    ["by the supplier's code, without spaces nor case", "pza aj p6", "Tornillo fix 8x50", "wrench6"],
    ["by barcode", "7798456777991", "Tornillo fix 8x50", "wrench6"],
    ["by its whole name", null, "LLAVE DE PASO 1/2", "valve"],
    ["an unknown code goes on to the name", "X-1", "Llave de paso 1/2", "valve"],
  ])("ADR-0034 §4: %s, nothing to check", async (...[, code, text, id]) => {
    expect(await match(text, { code })).toEqual(sure(id));
  });

  it.each([
    ["shortened as a delivery note writes them", 'LLAVE AJUST. PROF 6" 700', "wrench6"],
    ["with something else beside it", "CINTA AISL 1550 AZUL 20M CJ", "blue"],
  ])("RF-CO-10: by the words, %s: to be checked", async (_, text, id) => {
    expect(await match(text)).toMatchObject({ id, isGuess: true });
  });

  it("RF-CO-10: the measures are strict: never one of another, whatever the other words", async () => {
    expect(await match("TORN. FIX 8X50")).toEqual({ id: "screw50", isGuess: true, options: ["screw50"] });
    expect((await match("TORNILLO FIX 8X70")).id).toBeNull();
    expect((await match("CINTA AISL 1550 AZUL 10M")).id).toBeNull();
  });

  it("RF-CO-10: several alike: the ones to pick from, none chosen", async () => {
    expect(await match("Tornillo fix")).toEqual({
      id: null,
      isGuess: false,
      options: ["screw40", "screw50", "screw60"],
    });
  });

  it("RF-CO-10: of several with all that was read, the one that was ordered; of another measure, never", async () => {
    expect(await match("Tornillo fix", { ordered: ["screw60", "valve"] })).toEqual({
      id: "screw60",
      isGuess: true,
      options: ["screw40", "screw50", "screw60"],
    });
    expect((await match("Tornillo fix 8x50", { ordered: ["screw60"] })).id).toBe("screw50");
    expect((await match("Tornillo fix", { ordered: ["screw60", "screw40"] })).id).toBeNull();
  });

  it("RF-CO-10: a discontinued one is shown, never chosen", async () => {
    expect(await match("MARTILLO GALPONERO", { ordered: ["old"] })).toEqual({
      id: null,
      isGuess: false,
      options: ["old"],
    });
  });

  it.each([
    ["RF-CO-08: too far from every product, none", "Pinza pico loro 10"],
    ["RF-CO-08: nothing to compare, none", "- ."],
  ])("%s", async (_, text) => {
    expect(await match(text)).toEqual({ id: null, isGuess: false, options: [] });
  });
});
