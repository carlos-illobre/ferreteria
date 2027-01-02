// CU-05 RF-LP-03 RF-LP-11 ADR-0067 §3: the recipe of ERPA's list (SUPRABOND, BULIT…): one sheet whose first row holds its column
// names, one product per row, padded texts, a suggested price and an EAN. It does not say the VAT (RF-LP-06).
import type { ShippedRecipe } from "../shippedRecipes";

export const erpaRecipe: ShippedRecipe = {
  formatId: "erpa",
  columns: [
    ...[
      "ListaPrecio_Id",
      "DescripcionLista",
      "Producto_id",
      "Marca_Id",
      "CantidadCaja",
      "Envase",
      "Presentacion",
    ],
    ...[
      "DescripcionGrupo",
      "Descripcion",
      "ListaPrecio",
      "PrecioSugerido",
      "PRECIO_SUGERIDO_ONLINE",
      "CodigoBarra",
    ],
  ],
  recipe: {
    version: 1,
    supplier: "ERPA",
    isWithVat: null,
    blocks: [
      {
        header: {
          titles: ["ListaPrecio_Id", "Producto_id", "Marca_Id", "CantidadCaja", "Descripcion", "ListaPrecio"],
        },
        fields: {
          code: "Producto_id",
          // One row of the sample has no description: its group («Sierras») names it.
          name: { firstOf: ["Descripcion", "DescripcionGrupo"] },
          brand: "Marca_Id",
          presentation: { join: ["Presentacion", "Envase"], separator: ", " },
          barcodes: ["CodigoBarra"],
          // «12», «24 blisters», «10 tiras x 5 unidades» (50: the list prices each one).
          unitsPerPack: {
            column: "CantidadCaja",
            extract: ["{a:integer}{words}x {b:integer}{words}", "{a:integer}{words}"],
            whole: true,
            take: ["a", "b"],
            combine: "multiply",
          },
          price: "ListaPrecio",
          suggestedPrice: "PrecioSugerido",
        },
      },
    ],
  },
};
