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
  // Several percentages with one «%»: the eye hides every number of it (RF-PR-12).
  isAmount?: boolean;
}

type Said = Pick<SummaryPiece, "label" | "value" | "isAmount">;

type Texts = Record<ParamId, string>;

// Understood without having seen the screen; the section's name goes before.
const labels: Record<string, string> = {
  pcts: "Ganancia",
  vat: "IVA",
  round: "Redondeo",
  manualTh: "Aviso de precio manual",
  step: "Se vende de a",
  paperDays: "Ventas en papel hasta",
  offlineHours: "Sin internet hasta",
  days: "Se mira lo vendido en",
  countDiff: "Al contar, avisa una diferencia de",
  priceDiff: "Diferencia en factura",
  late: "Pedido atrasado a los",
  aiMax: "Tope mensual de IA",
  costUp: "Suba de costo",
  belowCost: "Venta bajo el costo",
  badRows: "Filas sin leer",
  symbolic: "Precio simbólico debajo de",
  errorYears: "Errores revisados",
  diagramVersions: "De cada diagrama se guardan",
};

const listed = (names: string[]): string =>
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
  if (!own.length) return { label: "", value: "Sin recargos" };
  const said = own.map((cell) => `${cell.name} ${withUnit(cell, texts[cell.id])}`);
  const hasDiscount = own.some((cell) => texts[cell.id].trim().startsWith("-"));
  return { label: hasDiscount ? "Recargo o descuento" : "Recargo", value: listed(said) };
};

const saidOf = (block: ParamBlock, texts: Texts): Said => {
  const cells = cellsOf(block);
  const id = blockIdOf(block);
  const label = String(labels[id]);
  if (id === "pay") return surcharges(cells, texts);
  if (id === "pcts")
    return { label, value: `${listed(cells.map((cell) => texts[cell.id] || "vacío"))} %`, isAmount: true };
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
