// CU-05 RF-LP-03 RF-LP-05 RF-LP-11 RF-LP-13 RF-LP-16 ADR-0067 §3: the recipe of IXNOVA's list: notes, the header, group rows («Grupo
// : 01- …») and products; prices net of VAT as its banner says; the offers, in their own sheet, are for the presentation, and the
// ones from a quantity on are a quantity discount, said as written.
import type { Source } from "../recipe/recipeTypes";
import { notNeeded } from "../settle/notNeeded";
import type { ShippedRecipe } from "../shippedRecipes";

const offer = (value: string): Source => ({ lookup: "offers", value });
// «24 a 9999999 u.: …»: up to this, it is a real limit.
const noLimit = 9999;

export const ixnovaRecipe: ShippedRecipe = {
  formatId: "ixnova",
  // «Cambios de precios» compares with the list before; «Precio de lista», in the offers, is the one of the list.
  rulings: [
    notNeeded("columns", ["Marca", "Descripción", "Precio de lista"]),
    notNeeded("sheet", ["Cambios de precios"]),
  ],
  recipe: {
    version: 1,
    supplier: "IXNOVA",
    decimal: ",",
    isWithVat: { rules: [{ pattern: "sin iva", value: false }] },
    lookups: {
      offers: {
        sheets: { only: "Ofertas vigentes" },
        optional: true,
        header: { titles: ["Marca", "Cod Articulo", "Oferta 1", "Vigente hasta"] },
        key: "Cod Articulo",
        values: {
          price: { column: "Oferta 1", extract: "1 u{*}$ {p:number}{*}", whole: true },
          until: "Vigente hasta",
          from: {
            column: "Oferta 1",
            extract: "{n:integer} a {m:integer} u.{t:text}",
            whole: true,
            take: "n",
          },
          most: {
            column: "Oferta 1",
            extract: "{n:integer} a {m:integer} u.{t:text}",
            whole: true,
            take: "m",
          },
          terms: {
            column: "Oferta 1",
            extract: "{n:integer} a {m:integer} u.{t:text}",
            whole: true,
            take: "t",
          },
        },
      },
    },
    blocks: [
      {
        header: {
          titles: ["Marca", "Cod Articulo", "Descripción", "Precio IXNOVA", "Precio Unitario", "IVA"],
        },
        // Rows with a code are products; the rest (groups, notes) only organize the list.
        products: { value: "Cod Articulo", is: "filled" },
        required: ["vatRateE2"],
        fields: {
          code: "Cod Articulo",
          brand: "Marca",
          // «(Dcto. 10 x 6 Unds.)», «(DCTO X 12-24U)».
          name: { column: "Descripción", remove: "( dcto{*})" },
          quantityNote: {
            join: [
              { column: "Descripción", extract: "( dcto{*})", trim: "()" },
              {
                firstOf: [
                  {
                    template: {
                      text: "{n} u. o más{t}, hasta el {d}",
                      with: { n: offer("from"), t: offer("terms"), d: offer("until") },
                      when: { value: offer("most"), greaterThan: { constant: noLimit } },
                    },
                  },
                  {
                    template: {
                      text: "{n} a {m} u.{t}, hasta el {d}",
                      with: { n: offer("from"), m: offer("most"), t: offer("terms"), d: offer("until") },
                    },
                  },
                ],
              },
            ],
            separator: " · ",
          },
          price: "Precio Unitario",
          vatRate: "IVA",
          unitsPerPack: { packFromPrices: { pack: "Precio IXNOVA", unit: "Precio Unitario" } },
          offer: { price: { from: offer("price"), perPack: true }, until: offer("until") },
        },
      },
    ],
  },
};
