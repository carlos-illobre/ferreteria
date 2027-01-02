// RF-LP-20 RF-LP-21 ADR-0067 §5: a new list against the one in force: what waits, what it asks and what each answer does.
import { describe, expect, it } from "vitest";
import {
  head,
  listOf,
  inForceOfProducts,
  pricesOf,
  readAsking,
  talk,
  type Asking,
  type Cells,
} from "./askingFixtures";

const rows = listOf(30);
const before = inForceOfProducts(readAsking(rows).products);
const asksOf = (sheet: Cells | Record<string, Cells>, asking: Asking = {}): string[] => {
  const { causeKinds, asked } = readAsking(sheet, { inForce: before, ...asking });
  return [...causeKinds, asked?.variants[0]?.question.ask ?? ""];
};

describe("against the list in force (RF-LP-20, RF-LP-21)", () => {
  it("RF-LP-20: products that are gone: a few are told; many, or a stretch of them, asked", () => {
    const few = readAsking(
      rows.filter((_, at) => at !== 5 && at !== 12),
      { inForce: before },
    );
    expect(few).toMatchObject({ state: "sure", gone: [{ code: "A4" }, { code: "A11" }] });
    const many = [head, ...rows.slice(1).filter((_, at) => at % 3 !== 0)];
    expect(asksOf(many)).toEqual(["gone", "Faltan 10 productos. ¿El proveedor ya no los vende?"]);
    expect(asksOf([head, ...rows.slice(7)])[0]).toBe("gone");
    expect(talk(many, { inForce: before }, ["ya no los vende"]).sheet.state).toBe("sure");
    expect(talk(many, { inForce: before }, ["falta una parte"]).sheet.state).toBe("refused");
  });

  it("RF-LP-20: a list imported before its places were kept still compares", () => {
    const placeless = {
      ...before,
      products: before.products.map((one) => ({ ...one, sheet: null, row: null })),
    };
    const many = [head, ...rows.slice(1).filter((_, at) => at % 3 !== 0)];
    expect(readAsking(many, { inForce: placeless }).causeKinds).toEqual(["gone"]);
  });

  it("RF-LP-20: a whole brand that is gone", () => {
    const branded = (list: Cells): Cells =>
      list.map((row, at) => [...row, at ? (at % 10 ? "Uno" : "Dos") : "Marca"]);
    const asking = { fields: { brand: "Marca" } };
    const inForce = inForceOfProducts(readAsking(branded(rows), asking).products);
    const without = branded(rows).filter((row) => row[3] !== "Dos");
    expect(readAsking(without, { ...asking, inForce }).causeKinds).toEqual(["gone"]);
  });

  it("RF-LP-20: nearly every price down asks if it is the new one", () => {
    const down = listOf(30, (price, at) => price * (0.93 + (at % 5) / 100));
    expect(asksOf(down)).toEqual(["down", "Casi todos los precios bajan. ¿Es la lista nueva?"]);
    expect(talk(down, { inForce: before }, ["Sí, es la nueva"]).sheet.state).toBe("sure");
  });

  it("RF-LP-06 RF-LP-20: nearly every price moved by a VAT, or the two readings say another thing of it: it asks", () => {
    const withVat = listOf(30, (price) => price * 1.21);
    expect(asksOf(withVat)).toEqual(["vat", "¿Los precios de esta lista incluyen IVA?"]);
    const { sheet } = talk(withVat, { inForce: before }, ["Sí, con IVA"]);
    expect(sheet).toMatchObject({ state: "sure", isWithVat: true });
    // Though no price moved.
    expect(asksOf(rows, { recipe: { isWithVat: true } })).toEqual([
      "vat",
      "¿Los precios de esta lista incluyen IVA?",
    ]);
  });

  it("RF-LP-20 RF-LP-21: a price that moved too much asks for it, and may be right", () => {
    const jumped = listOf(30, (price, at) => (at === 3 ? price * 4 : at === 9 ? price / 4 : price));
    const sheet = readAsking(jumped, { inForce: before });
    expect(sheet.causeKinds).toEqual(["jump", "jump"]);
    expect(sheet.asked?.variants[0]?.question.changes).toEqual([]);
    const price = Number(jumped[4]?.[2]);
    const answers = ["Sí, vale", "No: que siga"];
    const done = talk(jumped, { inForce: before }, answers).sheet;
    expect(done).toMatchObject({ state: "sure", kept: ["A9"] });
    expect(pricesOf(done)["A3"]).toBe(price);
  });

  it("RF-LP-21: another VAT rate than the one of before", () => {
    const rated = (rate: number): Cells =>
      rows.map((row, at) => [...row, at ? (at === 3 ? rate : 21) : "IVA"]);
    const asking = { fields: { vatRate: "IVA" } };
    const inForce = inForceOfProducts(readAsking(rated(21), asking).products);
    const sheet = readAsking(rated(10.5), { ...asking, inForce });
    expect(sheet.causeKinds).toEqual(["jump"]);
    expect(talk(rated(10.5), { ...asking, inForce }, ["Sí, el IVA cambió"]).sheet.state).toBe("sure");
    expect(talk(rated(10.5), { ...asking, inForce }, ["está mal"]).sheet.kept).toEqual(["A2"]);
  });

  it("RF-LP-21: prices of the product beside, and the price where the suggested one was", () => {
    const slid = listOf(30, (price, at) => (at > 9 && at < 18 ? Number(rows[at + 2]?.[2]) : price));
    expect(readAsking(slid, { inForce: before }).causeKinds[0]).toBe("slide");
    const two = (a: number, b: number): Cells =>
      rows.map(
        (row, at) =>
          [
            row[0],
            row[1],
            at ? Number(row[2]) * a : "Precio",
            at ? Number(row[2]) * b : "Sugerido",
          ] as Cells[number],
      );
    const asking = { fields: { suggestedPrice: "Sugerido" } };
    const inForce = inForceOfProducts(readAsking(two(1, 1.3), asking).products);
    const swapped = readAsking(two(1.3, 1), { ...asking, inForce });
    expect(swapped.causeKinds[0]).toBe("slide");
    const { sheet } = talk(two(1.3, 1), { ...asking, inForce }, ["cell Sugerido", "cell Sugerido"]);
    expect(sheet.causeKinds).not.toContain("slide");
    expect(pricesOf(sheet)["A0"]).toBe(100);
  });
});
