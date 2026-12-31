// CU-02 RF-CF-02: what a folded section says of its values, as they are on the screen, unsaved changes included: nothing has to be
// opened to know one.
import { cellsOf } from "@shared/admin/cellsOf";
import { isParamValueValid, readParamValue } from "@shared/admin/paramValue";
import type { ParamBlock, ParamCell, ParamId } from "@shared/admin/types";
import type { Admin } from "./createAdmin";
import { isUnitBefore } from "./paramText";
import { blockIdOf } from "./paramSearch";

export type PieceState = "same" | "changed" | "invalid";

export interface SummaryPiece {
  id: string;
  label: string;
  value: string;
  state: PieceState;
}

type Texts = Record<ParamId, string>;

const labels: Record<string, string> = {
  pcts: "Ganancia",
  round: "Redondeo",
  manualTh: "Precio manual",
  step: "Paso",
  paperDays: "Papel hasta",
  offlineHours: "Sin internet",
  days: "Se mide en",
  countDiff: "Conteo avisa desde",
  priceDiff: "Factura avisa desde",
  late: "Pedido atrasado a los",
  aiMax: "Tope de IA",
  costUp: "Suba de costo",
  belowCost: "Bajo el costo",
  badRows: "Sin leer",
  symbolic: "Simbólico",
  errorYears: "Errores",
  diagramVersions: "Se guardan",
};

export const listed = (names: string[]): string =>
  names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} y ${names.at(-1)}`;

const one = (word: string): string => ({ días: "día", años: "año", versiones: "versión" })[word] ?? word;

const withUnit = (cell: ParamCell, text: string): string => {
  if (!text.trim()) return "vacío";
  // Its unit is in its name, not in the cell (RF-AN-10).
  const unit = cell.unit ?? "años";
  if (isUnitBefore(unit)) return `${unit} ${text}`;
  return `${text} ${text === "1" ? one(unit) : unit}`;
};

// Only the methods that change the price, each with its sign said in words.
const surcharges = (cells: ParamCell[], texts: Texts): { label: string; value: string } => {
  const own = cells.filter((cell) => readParamValue(cell, texts[cell.id]) !== 0);
  if (!own.length) return { label: "Medios de pago", value: "sin recargo" };
  const said = own.map((cell) => `${cell.name} ${withUnit(cell, texts[cell.id])}`);
  const isAll = own.every((cell) => (readParamValue(cell, texts[cell.id]) ?? 0) > 0);
  return { label: isAll ? "Recargo" : "Recargo o descuento", value: listed(said) };
};

const saidOf = (block: ParamBlock, texts: Texts): { label: string; value: string } => {
  const cells = cellsOf(block);
  const id = blockIdOf(block);
  const label = labels[id] ?? "";
  if (id === "pay") return surcharges(cells, texts);
  if (id === "pcts") return { label, value: `${listed(cells.map((cell) => texts[cell.id] || "vacío"))} %` };
  return { label, value: listed(cells.map((cell) => withUnit(cell, texts[cell.id]))) };
};

export const summaryOf = (store: Admin, blocks: ParamBlock[]): SummaryPiece[] => {
  const texts = store.typed.value;
  const stateOf = (cells: ParamCell[]): PieceState => {
    if (cells.some((cell) => !isParamValueValid(cell, texts[cell.id]))) return "invalid";
    return cells.some((cell) => store.changed.value.includes(cell)) ? "changed" : "same";
  };
  return blocks.map((block) => {
    if (block.type === "tags")
      return { id: block.id, label: "", value: listed(store.categories.value), state: "same" };
    return { id: blockIdOf(block), ...saidOf(block, texts), state: stateOf(cellsOf(block)) };
  });
};
