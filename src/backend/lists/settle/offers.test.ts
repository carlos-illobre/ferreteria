// RF-LP-16 RF-LP-21 ADR-0067 §8: an offer against the price of the list, the offer of before, and the product its row says.
import { expect, it } from "vitest";
import { inForceOfProducts, listOf, questionOf, readAsking, talk, type Cells } from "./askingFixtures";

const offers = (
  change: (offer: number, at: number) => number | null,
  names?: (at: number) => string,
): Record<string, Cells> => {
  const rows = listOf(20);
  return {
    Lista: rows,
    Ofertas: rows.map((row, at) =>
      at
        ? [row[0], names?.(at) ?? row[1], change(Number(row[2]) * 0.8, at)]
        : ["Código", "Producto", "Oferta"],
    ) as Cells,
  };
};
const lookup = {
  sheets: { only: "Ofertas" },
  header: { titles: ["Código", "Oferta"] },
  ...{ key: "Código", values: { price: "Oferta", name: "Producto" } },
};
const fields = { offer: { price: { from: { lookup: "offers", value: "price" } } } };
const shared = {
  fields,
  recipe: { lookups: { offers: lookup } },
} as never as { fields: object };
const few = offers((offer, at) => (at > 4 ? null : offer));
const inForce = inForceOfProducts(readAsking(few, shared).products);
const asking = { ...shared, inForce };
const whyOf = (sheets: Record<string, Cells>): string | null | undefined =>
  readAsking(sheets, asking).asked?.variants[0]?.question.why;

it("RF-LP-16: an offer like the one of before asks nothing", () => {
  const sheet = readAsking(few, asking);
  expect(sheet.state).toBe("sure");
  expect(sheet.products[0]?.offerPriceE4).toBe(800_000);
});

it.each([
  [10, "no es más barata"],
  [0.1, "menos de la mitad"],
])("RF-LP-16: %s times itself", (by, why) =>
  expect(whyOf(offers((offer, at) => (at > 4 ? null : at === 2 ? offer * by : offer)))).toContain(why),
);

it("RF-LP-16: far from the one it had", () => {
  const dear = {
    ...inForce,
    products: inForce.products.map((one) => ({ ...one, offerE4: one.offerE4 && one.offerE4 / 2 })),
  };
  expect(readAsking(few, { ...asking, inForce: dear }).asked?.variants[0]?.question.why).toContain(
    "cambió mucho",
  );
});

it("RF-LP-16: the row of the offer says another product; no, and it goes without the offer", () => {
  const slid = offers(
    (offer, at) => (at > 4 ? null : offer),
    (at) => `Artículo ${at}`,
  );
  const sheet = readAsking(slid, asking);
  expect(questionOf(sheet)).toMatchObject({
    ...{
      ask: "¿La oferta de este producto está bien?",
      why: "En la fila de la oferta figura otro producto.",
    },
    options: [{ text: "Sí, es $ 80,00, sin fecha" }, { text: "No: sin la oferta" }],
  });
  const { sheet: without } = talk(slid, asking, ["No: sin la oferta"]);
  expect(without).toMatchObject({ state: "sure" });
  expect(without.products.every(({ offerPriceE4 }) => offerPriceE4 === null)).toBe(true);
  // A name of nobody says nothing.
  expect(
    readAsking(
      offers(
        (offer, at) => (at > 4 ? null : offer),
        () => "Otro",
      ),
      asking,
    ).state,
  ).toBe("sure");
});

it("RF-LP-16: an offer that had ended when the list came out is asked about", () => {
  const until = (day: string): Record<string, Cells> => ({
    Lista: [["Lista del 14/8/2026 (45/13/2026)"], ...listOf(20)],
    Ofertas: [
      ["Código", "Producto", "Oferta", "Hasta"],
      ["A1", "Artículo 1", 190, day],
    ],
  });
  const from = (value: string): object => ({ lookup: "offers", value });
  const values = { price: "Oferta", name: "Producto", until: "Hasta" };
  const dated = {
    fields: { offer: { price: { from: from("price") }, until: from("until") } },
    recipe: { lookups: { offers: { ...lookup, values } } },
  } as never as { fields: object };
  const before = inForceOfProducts(readAsking(until("1/9/2026"), dated).products);
  expect(readAsking(until("1/9/2026"), { ...dated, inForce: before }).state).toBe("sure");
  const sheet = readAsking(until("1/8/2026"), { ...dated, inForce: before });
  expect(sheet.asked?.variants[0]?.question.why).toContain("ya había terminado");
});
