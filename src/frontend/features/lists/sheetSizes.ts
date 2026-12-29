// RF-VP-09 RF-VP-12, ADR-0059 §5: the sizes a sheet is drawn with, the same as in Sheet.module.css, and where it opens. On
// the phone it opens at its header, with the names at the left edge: the price that comes after them is in sight.
import type { SheetTab } from "@shared/lists/sheetTypes";
import { phoneSheetWidths, sheetWidths } from "./sheetWidths";

export interface SheetSizes {
  widths: number[];
  rowHeight: number;
  headHeight: number;
  opensAt: { left: number; top: number };
}

const headHeight = 40;
const noteHeight = 27;

const phoneStart = ({ head, nameColumn }: SheetTab, widths: number[]): SheetSizes["opensAt"] => ({
  left: widths.slice(0, nameColumn ?? 0).reduce((sum, width) => sum + width, 0),
  top: (head ?? 0) * noteHeight,
});

export const sheetSizes = (tab: SheetTab, isPhone: boolean): SheetSizes => {
  if (!isPhone) return { widths: sheetWidths(tab), rowHeight: 36, headHeight, opensAt: { left: 0, top: 0 } };
  const widths = phoneSheetWidths(tab);
  return { widths, rowHeight: 56, headHeight, opensAt: phoneStart(tab, widths) };
};
