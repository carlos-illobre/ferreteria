// CU-04 RF-LP-21 RF-LP-22: what the screen of a sheet on its way says of it.
import { countText } from "@modules/es-ar/shared/countText";
import { formatDecimal } from "@modules/es-ar/shared/formatDecimal";
import { formatThousands } from "@modules/es-ar/shared/formatThousands";
import type { SheetPath, SheetQuestion, SheetResult } from "@shared/lists/sheetPathTypes";
import { sheetTitle } from "./sheetTexts";

// Until somebody says whose it is, it has no name of its own: the file's is long, and is beside the question.
export const pathTitle = ({ supplier, file }: SheetPath, isPhone: boolean): string =>
  supplier === null ? "Planilla nueva" : sheetTitle({ supplier, file }, isPhone);

export const turnText = ({ turn, isBeforeImporting }: SheetQuestion): string => {
  if (turn) return `Pregunta ${turn.at} de ${turn.of}`;
  return isBeforeImporting ? "Antes de importar" : "Una pregunta";
};

// «La respuesta vale para 12 filas»: only when it is for more than the one in sight.
export const solvesText = ({ solves }: SheetQuestion): string | null =>
  solves > 1 ? `La respuesta vale para ${formatThousands(solves)} filas.` : null;

export const averageText = (percent: number | null): string | null =>
  percent === null ? null : `${percent < 0 ? "−" : "+"} ${formatDecimal(Math.abs(percent))} % en promedio`;

const mostRows = 3;

// «Filas 88, 131, 204 y 11 más».
export const rowsText = (rows: number[]): string => {
  const shown = rows.slice(0, mostRows).map(formatThousands);
  const rest = rows.length - shown.length;
  const last = rest > 0 ? `${formatThousands(rest)} más` : shown.pop();
  const before = shown.join(", ");
  return `${rows.length === 1 ? "Fila" : "Filas"} ${before ? `${before} y ` : ""}${last}`;
};

export const unreadText = ({ note, rows }: SheetResult["unread"][number]): string =>
  [note.replace(/\.$/, ""), rowsText(rows)].filter(Boolean).join(". ");

export const cellsText = ({ cellCount }: SheetResult): string =>
  `Coinciden ${countText(cellCount, "celda", { hasThousands: true })} de datos.`;

export const importingText = (seconds: number): string =>
  seconds === 0 ? "Importando la lista…" : `Se importa en ${countText(seconds, "segundo")}`;
