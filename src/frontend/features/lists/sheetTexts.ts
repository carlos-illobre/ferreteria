// CU-27: what an open sheet says of itself.
import { countText } from "@modules/es-ar/shared/countText";
import type { SheetTab, SheetViewData } from "@shared/lists/sheetTypes";

// «IXNOVA lista 48.xlsx · importada el 25/11», «… · importada hoy, 09:12»; one nobody read has its name as the title.
export const sheetOrigin = ({ supplier, file, when }: SheetViewData): string => {
  const day = /^\d/.test(when) ? `el ${when}` : when.toLowerCase();
  return supplier === null ? `Subida ${day} · todavía sin lector` : `${file} · importada ${day}`;
};

export const sheetTitle = (
  { supplier, file }: Pick<SheetViewData, "supplier" | "file">,
  isShort: boolean,
): string => {
  if (supplier === null) return file;
  return isShort ? supplier : `Planilla de ${supplier}`;
};

// RF-VP-14: «2 columnas y 1 fila ocultas en el archivo»; null when nothing is.
export const sheetHidden = ({ hiddenRows, hiddenColumns }: SheetTab): string | null => {
  const parts = [
    hiddenColumns && countText(hiddenColumns, "columna"),
    hiddenRows && countText(hiddenRows, "fila"),
  ].filter(Boolean);
  if (!parts.length) return null;
  return `${parts.join(" y ")} ${hiddenRows + hiddenColumns === 1 ? "oculta" : "ocultas"} en el archivo`;
};

// «A» … «Z», «AA»: the letters a spreadsheet gives its columns.
export const columnLetters = (at: number): string => {
  const last = String.fromCharCode(65 + (at % 26));
  return at < 26 ? last : columnLetters(Math.floor(at / 26) - 1) + last;
};

// RF-LP-21: a column by its title, or by its letter when it has none.
export const columnName = (column: { at: number; title: string } | undefined): string => {
  if (!column) return "la planilla";
  return column.title ? `la columna «${column.title}»` : `la columna ${columnLetters(column.at)}`;
};
