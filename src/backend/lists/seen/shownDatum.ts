// RF-LP-22 ADR-0067 §8: whether the cells of the sheet, as a person sees them, say a value the system uses: each datum written back as
// the supplier writes it (the price of the unit times what the pack brings, 21 as «21 %» or «0,21»).
import { foldText } from "../recipe/foldText";
import { shownNumbers, type Mark, type ShownNumber } from "./shownNumbers";

// The text of a cell, and how the numbers of its column write their decimals.
export interface ShownCell {
  text: string;
  marks: Set<Mark>;
}

const slack = 1e-9;

const numbersIn = (cells: ShownCell[]): ShownNumber[] =>
  cells.flatMap(({ text, marks }) => shownNumbers(text, marks));

// Only the rounding of what the cell shows is allowed, and what was lost on storing it.
const isNear = ({ value, decimals }: ShownNumber, wanted: number, lost = 0): boolean =>
  Math.abs(value - wanted) <= 0.5 / 10 ** decimals + lost + slack * Math.abs(wanted);

// Half a ten-thousandth of a peso: what a stored price rounds.
const storedRounding = 0.5 / 10_000;

export const showsAmount = (cells: ShownCell[], { e4, scale }: { e4: number; scale: number }): boolean => {
  const wanted = e4 / 10_000 / scale;
  return numbersIn(cells).some((shown) => isNear(shown, wanted, storedRounding / scale));
};

// A code kept as a number is shown with its thousands («1.234»); one inside a longer text is a word of it.
export const showsCode = (cells: ShownCell[], code: string): boolean => {
  const wanted = foldText(code);
  return cells.some(({ text }) => {
    const shown = foldText(text);
    if (shown === wanted || shown.replaceAll(".", "") === wanted) return true;
    return shown.split(/[\s()[\]{}:;,|]+/).includes(wanted);
  });
};

const wordsOf = (text: string): string[] => foldText(text).match(/[\p{L}\d]+/gu) ?? [];

// Every word of it: the recipe may have taken out another datum from the same cell, or joined two cells.
export const showsText = (cells: ShownCell[], value: string): boolean => {
  const shown = new Set(cells.flatMap(({ text }) => wordsOf(text)));
  return wordsOf(value).every((word) => shown.has(word));
};

// The numbers of a note put together by the recipe («x 10 un. $ 80,00 c/u»): its words may be the recipe's.
export const showsNumbers = (cells: ShownCell[], value: string): boolean => {
  const shown = numbersIn(cells);
  return shownNumbers(value, new Set()).every((wanted) => shown.some((one) => isNear(one, wanted.value)));
};

export const showsPercent = (cells: ShownCell[], rateE2: number): boolean =>
  numbersIn(cells).some((shown) => isNear(shown, rateE2 / 100) || isNear(shown, rateE2 / 10_000));

// As it is; the product of what the cell says («10 tiras x 5»); or what the price of the pack has of the unit's.
export const showsUnits = (cells: ShownCell[], units: number): boolean => {
  const numbers = numbersIn(cells);
  const product = numbers.reduce((total, { value }) => total * value, 1);
  const [pack, unit] = numbers;
  const isOfPrices = pack && unit ? isNear(unit, pack.value / units) : false;
  return numbers.some(({ value }) => value === units) || product === units || isOfPrices;
};
