// CU-06
// «Importada hoy, 09:12 · hoja «Herramientas»»: when the list in use came, and from which sheet.
import type { ProductFile } from "@shared/catalog/types";

export const listText = ({ product, listSheet }: ProductFile, hasSheet: boolean): string => {
  const date = product.listDate.charAt(0).toUpperCase() + product.listDate.slice(1);
  return hasSheet && listSheet ? `${date} · hoja «${listSheet}»` : date;
};
