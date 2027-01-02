// RF-LP-23: what a product's row in its supplier's sheet says of itself, in words.
import { countText } from "@modules/es-ar/shared/countText";
import type { PriceDoubt, ProductRow } from "@shared/lists/productRowTypes";

const lower = (text: string): string => `${text.charAt(0).toLowerCase()}${text.slice(1)}`;

// «fila 214», «filas 214 y 388»: after «En la planilla de ERPA».
export const placeText = ({ rows }: Pick<ProductRow, "rows">): string | null => {
  const numbers = rows.map(({ row }) => String(row));
  const last = numbers.pop();
  if (last === undefined) return null;
  return numbers.length ? `filas ${numbers.join(", ")} y ${last}` : `fila ${last}`;
};

// Why there is no row to see; null: there is.
export const missingText = ({ state, list, supplier }: ProductRow): string | null => {
  if (state === "found") return null;
  if (!list) return `Todavía no hay una lista importada de ${supplier}.`;
  return state === "noFile"
    ? "El archivo de esa lista ya no está guardado."
    : "El código de este producto no está en la planilla.";
};

// What to know before trusting the price: each one, only if it is so.
const notes: ((row: ProductRow) => string | false | null)[] = [
  ({ rows }) => rows.length > 1 && `Su código está en ${rows.length} filas.`,
  ({ isGone, supplier }) => isGone && `Ya no viene en la lista de ${supplier}.`,
  ({ keptSince }) => keptSince && `Sin actualizar: su precio es el de la lista del ${keptSince}.`,
  ({ hiddenColumns: count }) =>
    count > 0 &&
    `${countText(count, "columna")} ${count === 1 ? "escondida" : "escondidas"} por el proveedor.`,
  ({ waiting }) =>
    waiting &&
    `Hay una lista más nueva sin importar: «${waiting.file}», subida ${lower(waiting.uploadedAt)}.`,
];

export const rowNotes = (row: ProductRow): string[] => notes.flatMap((noteOf) => noteOf(row) || []);

export const doubtText = ({ by, when, note }: PriceDoubt): string =>
  `Lo avisó ${by}, ${lower(when)}${note ? `: «${note}»` : "."}`;
