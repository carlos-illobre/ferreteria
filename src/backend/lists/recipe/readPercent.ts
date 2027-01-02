// RF-LP-05, ADR-0067 §1: a percentage: «21 %», «10,5», or 0.21 in a number cell that the sheet shows as 21 %.
import { cellText } from "../cellText";
import { RowError } from "./recipeError";
import { numberIn } from "./readAmount";

const valueOf = (cell: string | number): number =>
  typeof cell === "number" ? cell : numberIn(cellText(cell).replace("%", "").trim(), ",");

export type PercentAs = "auto" | "percent" | "fraction";

const isFraction = (cell: string | number, as: PercentAs): boolean =>
  as === "fraction" || (as === "auto" && typeof cell === "number" && cell < 1);

export const readPercent = (cell: string | number, as: PercentAs = "auto"): number => {
  const value = valueOf(cell);
  const percent = isFraction(cell, as) ? Number((value * 100).toFixed(6)) : value;
  if (percent < 0 || percent > 100) throw new RowError(`«${cellText(cell)}» no es un porcentaje`);
  return percent;
};
