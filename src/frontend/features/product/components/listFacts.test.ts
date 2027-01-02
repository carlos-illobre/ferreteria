// What a product's screen says of its supplier's list (CU-07, P-03): when it came and from which sheet, its VAT
// and the discount of the last order (RF-PR-08).
import { describe, expect, it } from "vitest";
import { products } from "@domain/mocks/products";
import { productFileOf } from "../mocks/productFiles";
import { listText } from "./listText";
import { listPriceName, vatFacts } from "./vatFacts";

const product = products.find(({ id }) => id === "p3");
if (!product) throw new Error("No mock llave");
const llave = productFileOf(product);

describe("the list's facts (CU-07)", () => {
  it.each([
    { hasSheet: true, listSheet: "Herramientas", text: "Importada hoy, 09:12 · hoja «Herramientas»" },
    { hasSheet: false, listSheet: "Herramientas", text: "Importada hoy, 09:12" },
    { hasSheet: true, listSheet: null, text: "Importada hoy, 09:12" },
  ])("CU-07: when the list came; with its sheet when known ($text)", ({ hasSheet, listSheet, text }) => {
    const product = { ...llave.product, listDate: "importada hoy, 09:12" };
    expect(listText({ ...llave, product, listSheet }, hasSheet)).toBe(text);
  });

  it.each([
    {
      name: "without VAT and no order",
      included: false,
      discount: null,
      facts: [["IVA", "21 %, no incluido"]],
    },
    {
      name: "with VAT and the last order's discount",
      included: true,
      discount: 8,
      facts: [
        ["IVA", "21 %, incluido"],
        ["Desc. último pedido", "8 %"],
      ],
    },
  ])("RF-PR-04, RF-PR-08: $name", ({ included, discount, facts }) => {
    const product = { ...llave.product, vatRate: 21, listIncludesVat: included, lastOrderDiscount: discount };
    expect(vatFacts(product)).toEqual(facts);
  });

  it("RF-PR-15: under the history, the prices say whether the list's VAT is in them", () => {
    expect(listPriceName({ ...llave.product, listIncludesVat: true })).toBe("Precio de lista con IVA");
    expect(listPriceName({ ...llave.product, listIncludesVat: false })).toBe("Precio de lista sin IVA");
  });
});
