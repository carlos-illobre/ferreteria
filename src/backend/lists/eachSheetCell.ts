// The cells of a sheet's row, from left to right, each with whether it is a number: a row's numbers come in order, so none
// is looked for twice (a sheet may have two million cells, RNF-30).
import type { SheetViewRow } from "@backend/app/sheetView";

export const eachSheetCell = (
  { cells, numbers }: SheetViewRow,
  use: (text: string, at: number, isNumber: boolean) => void,
): void => {
  let next = 0;
  cells.forEach((text, at) => {
    const isNumber = numbers[next] === at;
    if (isNumber) next += 1;
    use(text, at, isNumber);
  });
};
