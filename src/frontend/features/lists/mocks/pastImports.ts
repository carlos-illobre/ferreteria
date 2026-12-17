// CU-04 mocks: the past imports of Planillas.
import type { PriceImport } from "@shared/lists/types";

// «Importaciones anteriores»: the same imports Historial de precios shows.
const past = (
  [id, supplier, file, importedAt]: [string, string, string, string],
  [productCount, newCount, upCount, downCount, goneCount]: [number, number, number, number, number],
  averageChange: number,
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

export const pastImports: PriceImport[] = [
  past(["e11", "ERPA", "Lista ERPA noviembre.xlsx", "04/11"], [712, 9, 690, 4, 2], 6.1),
  past(["g11", "3GE", "3GE_precios_1125.xlsx", "03/11"], [2150, 18, 1702, 11, 6], 3.9),
  past(["i10", "IXNOVA", "IXNOVA lista 47.xlsx", "28/10"], [4087, 30, 3911, 22, 8], 5.2),
  past(["e10", "ERPA", "Lista ERPA octubre.xlsx", "06/10"], [705, 7, 688, 3, 1], 7.0),
];
