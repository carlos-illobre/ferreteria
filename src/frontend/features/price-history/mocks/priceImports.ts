import type { PriceImport } from "@shared/lists/types";

// docs/ux/maqueta price-history.html IMPS: every import, newest first.
const imported = (
  [id, supplier, file, importedAt]: [string, string, string, string],
  [productCount, newCount, upCount, downCount, goneCount]: [number, number, number, number, number],
  averageChange: number | null,
): PriceImport => ({
  id,
  supplier,
  file,
  importedAt,
  productCount,
  newCount,
  upCount,
  downCount,
  goneCount,
  averageChange,
});

export const priceImports: PriceImport[] = [
  imported(["e12", "ERPA", "Lista ERPA diciembre.xlsx", "Hoy, 09:12"], [729, 12, 684, 9, 5], 4.8),
  imported(["g12", "3GE", "3GE_precios_1225.xlsx", "02/12"], [2167, 21, 1630, 14, 4], 3.1),
  imported(["i11", "IXNOVA", "IXNOVA lista 48.xlsx", "25/11"], [4109, 25, 3870, 31, 3], 5.0),
  imported(["e11", "ERPA", "Lista ERPA noviembre.xlsx", "04/11"], [712, 9, 690, 4, 2], 6.1),
  imported(["g11", "3GE", "3GE_precios_1125.xlsx", "03/11"], [2150, 18, 1702, 11, 6], 3.9),
  imported(["i10", "IXNOVA", "IXNOVA lista 47.xlsx", "28/10"], [4087, 30, 3911, 22, 8], 5.2),
  imported(["e10", "ERPA", "Lista ERPA octubre.xlsx", "06/10"], [705, 7, 688, 3, 1], 7.0),
];

// ?case=first: ERPA's first list, with nothing before it to compare.
export const firstImport: PriceImport = imported(
  ["e10", "ERPA", "Lista ERPA octubre.xlsx", "06/10"],
  [705, 0, 0, 0, 0],
  null,
);
