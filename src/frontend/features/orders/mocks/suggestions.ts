// CU-12
// RF-IN-07: the products under their minimum stock, by supplier. The ones already out of stock come
// first.
import type { SuggestedProduct, SupplierSuggestions } from "@shared/orders/types";

const product = (name: string, [missing, listPrice]: [number, number], isOut = false): SuggestedProduct => ({
  productId: `sug-${name}`,
  name,
  missing,
  unit: null,
  listPrice,
  listIncludesVat: false,
  vatRate: 21,
  isOut,
});

export const suggestions: SupplierSuggestions[] = [
  {
    supplier: "ERPA",
    products: [
      product("Suprabond transparente 100 ml", [12, 2400], true),
      product("Destornillador Phillips #2", [5, 2880], true),
      product("Cinta métrica 5 m", [4, 2700], true),
      product("Masilla 250 g", [6, 1200]),
    ],
  },
  {
    supplier: "IXNOVA",
    products: [
      product("Disco de corte Norton 115 mm", [25, 640], true),
      product("Lija al agua 180", [20, 450]),
      product("Tarugos 8 mm x 100", [2, 2300]),
      product("Silicona neutra 280 ml", [6, 1000]),
    ],
  },
  {
    supplier: "3GE",
    products: [
      { ...product("Cable unipolar 2,5 mm² celeste", [100, 150], true), unit: "m" },
      product("Toma doble 10 A", [8, 1200]),
      product("Cinta aisladora 20 m", [10, 430]),
    ],
  },
];
