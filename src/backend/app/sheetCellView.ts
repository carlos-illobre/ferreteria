// RF-VP-14 RF-VP-15, ADR-0059 §2: one cell of a sheet as it is seen: its text on one line, a number and a date written
// as Argentina does, and whether it is a number. A text that is an amount («$ 1.234,50», «21%») counts as one; in a CSV,
// where everything is text, so does a whole number that does not start with zero.
import { withoutDirectionMarks } from "@modules/es-ar/shared/withoutDirectionMarks";
import { sheetDateText, type SheetDate } from "./sheetDateText";

// As the sheet's reader sends it (sheetView): a text, a number as SheetJS writes it («1,234.50») or a date.
export type RawSheetCell = string | { number: string } | SheetDate;

export interface SheetCellView {
  text: string;
  isNumber: boolean;
}

// «1,234.50» → «1.234,50»; a dot of the format's own text («U$S. 5») stays.
const swapSeparators = (text: string): string =>
  text.replace(/\d*(?:[.,]\d+)+/g, (digits) => digits.replace(/[.,]/g, (mark) => (mark === "," ? "." : ",")));

const oneLine = (text: string): string => withoutDirectionMarks(text).replace(/\s+/g, " ").trim();

const amount = /^(?:U\$S|[-+$\s])*\d[\d.,]*\s*%?$/;
const hasAmountMark = /[$%]|\d[.,]\d/;
const wholeNumber = /^[1-9]\d*$/;

const isAmount = (text: string, isCsv: boolean): boolean =>
  amount.test(text) && (hasAmountMark.test(text) || (isCsv && wholeNumber.test(text)));

export const sheetCellView = (cell: RawSheetCell, isCsv: boolean): SheetCellView => {
  if (typeof cell === "string") {
    const text = oneLine(cell);
    return { text, isNumber: isAmount(text, isCsv) };
  }
  if ("date" in cell) return { text: sheetDateText(cell), isNumber: false };
  return { text: oneLine(swapSeparators(cell.number)), isNumber: true };
};
