// RF-LP-21 ADR-0067 §8: a price with none of before: against the other amounts of its row, its sizes, and what other suppliers charge for the same.
import { describe, expect, it } from "vitest";
import { inForceOfProducts, listOf, questionOf, readAsking, talk, type Cells } from "./askingFixtures";
import type { Product } from "./causeTypes";
import { outOfFamily } from "./outOfLine";

const isOwn = (kind: string): boolean => !kind.startsWith("new");
// The suggested price of each one, 1,6 times its own.
const withSuggested = (
  change: (price: number, at: number) => number,
  ratio: (at: number) => number = () => 1.6,
): Cells =>
  listOf(60).map((row, at) => {
    if (!at) return [...row, "Sugerido"];
    const price = Number(row[2]);
    return [row[0], row[1], change(price, at), Math.round(price * ratio(at) * 100) / 100] as Cells[number];
  });
const fields = { suggestedPrice: "Sugerido" };
const kindsOf = (rows: Cells, more = {}): string[] =>
  readAsking(rows, { fields, isNew: true, ...more }).causeKinds.filter(isOwn);

describe("the first list (RF-LP-21)", () => {
  it("RF-LP-21: a price ten times its own breaks the proportion the others keep with the suggested one", () => {
    expect(kindsOf(withSuggested((price) => price))).toEqual([]);
    expect(kindsOf(withSuggested((price, at) => (at === 9 ? price * 10 : price)))).toEqual(["odd"]);
    // «El doble» is a mark-up somebody chose.
    expect(kindsOf(withSuggested((price, at) => (at === 9 ? price * 0.8 : price)))).toEqual([]);
  });

  it("RF-LP-21: where many have a proportion of their own, only what is far from all of them", () => {
    const ratio = (at: number): number => (at % 2 ? 0.9 : at % 8 ? 0.95 : 0.7 + at / 400);
    expect(kindsOf(withSuggested((price) => price, ratio))).toEqual([]);
    expect(kindsOf(withSuggested((price, at) => (at === 9 ? price / 100 : price), ratio))).toEqual(["odd"]);
  });

  it("RF-LP-21: amounts that keep no proportion say nothing", () => {
    expect(
      kindsOf(
        withSuggested(
          (price) => price,
          (at) => 1.1 + at / 7,
        ),
      ),
    ).toEqual([]);
    expect(
      kindsOf(
        withSuggested(
          (price) => price,
          (at) => (at % 2 ? 1.6 : 1.1 + at / 7),
        ),
      ),
    ).toEqual([]);
  });

  it("RF-LP-21: a new product of a later list, too; one of before is compared with its price", () => {
    const rows = withSuggested((price, at) => (at === 9 || at === 60 ? price * 1.3 : price));
    const inForce = inForceOfProducts(
      readAsking(
        withSuggested((price) => price),
        { fields },
      ).products.slice(0, 59),
    );
    const sheet = readAsking(rows, { fields, inForce });
    expect(sheet.causeKinds).toEqual(["odd"]);
    expect(questionOf(sheet)).toMatchObject({ solves: 1, product: { name: "Artículo 59" } });
  });

  it("RF-LP-21: a price of nought is asked about", () => {
    expect(
      kindsOf(
        listOf(20, (price, at) => (at === 3 ? 0 : price)),
        { fields: {} },
      ),
    ).toEqual(["fault"]);
  });

  it("RF-LP-21: very far from what another supplier charges for the same name", () => {
    const named = (price: number): Cells => [
      ...listOf(20),
      ["Z1", "Pinza universal aislada 8 pulgadas", price],
    ];
    const other = {
      ...inForceOfProducts(readAsking(named(200)).products),
      products: inForceOfProducts(readAsking(named(200)).products).products.slice(-1),
    };
    const asking = { more: { inForce: { Otro: other } } };
    const far = readAsking(named(2000), asking);
    expect(far.causeKinds.filter(isOwn)).toEqual(["odd"]);
    expect(readAsking(named(20), asking).causeKinds.filter(isOwn)).toEqual(["odd"]);
    expect(readAsking(named(260), asking).causeKinds.filter(isOwn)).toEqual([]);
    const { rulings } = talk(named(2000), asking, ["«Precio»", "«Precio»", "«Precio»", "sin IVA"]);
    expect(questionOf(readAsking(named(2000), asking, rulings)).why).toContain(
      "Otro vende el mismo producto",
    );
  });
});

it("RF-LP-21: a size far from the ones beside it is among the first ones asked", () => {
  const sizes = [100, 120, 1500, 160, 1.5, 200].map((price, at) => ({
    ...{
      code: `C${at}`,
      name: `Cinta ${at + 1} mm`,
      brand: null,
      sheet: "Lista",
      listPriceE4: price * 10_000,
    },
  })) as unknown as Product[];
  expect(outOfFamily(sizes).map(({ code }) => code)).toEqual(["C2", "C4"]);
});
