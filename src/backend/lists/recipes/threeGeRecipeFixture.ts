// Tests only: the recipe of 3GE's list: sheet «Lista», a group row with only the brand before its products, and the price by the
// pack as a quantity discount. The application ships without it (ADR-0067 §3).
import type { Recipe } from "../recipe/recipeTypes";

export const threeGeRecipe: Recipe = {
  version: 1,
  supplier: "3GE",
  isWithVat: null,
  blocks: [
    {
      sheets: { only: "Lista" },
      header: { titles: ["Código", "Descripción", "Precio Unitario", "Bulto", "Precio Bulto"] },
      // 3GE's catch-all group is not a brand.
      groups: [
        { when: { onlyFilled: ["Código"] }, set: { brand: { column: "Código", map: { Varios: null } } } },
      ],
      fields: {
        code: "Código",
        name: "Descripción",
        brand: { group: "brand" },
        price: "Precio Unitario",
        unitsPerPack: "Bulto",
        quantityNote: {
          template: {
            text: "x {u} un. $ {p:money} c/u",
            with: { u: "Bulto", p: "Precio Bulto" },
            when: { value: "Precio Bulto", lessThan: "Precio Unitario" },
          },
        },
      },
    },
  ],
};
