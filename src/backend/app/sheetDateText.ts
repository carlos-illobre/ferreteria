// RF-VP-14, ADR-0059 §2: a sheet's date as Argentina writes it, with the parts its format shows: day/month/year,
// month/year, day/month, the time, or a day with its time.
export interface SheetDate {
  // The cell's number format («m/d/yy», «mmm-yy», «dd/mm/yyyy h:mm»).
  format: string;
  // SheetJS's parts of the date.
  date: { y: number; m: number; d: number; H: number; M: number };
}

const two = (value: number): string => String(value).padStart(2, "0");

// The format without its quoted texts, its escapes nor its brackets (a locale, a color): only its letters.
const lettersOf = (format: string): string => format.toLowerCase().replace(/"[^"]*"|\\.|\[[^\]]*\]/g, "");

const parts: [letter: string, text: (date: SheetDate["date"]) => string][] = [
  ["d", ({ d }) => two(d)],
  ["m", ({ m }) => two(m)],
  ["y", ({ y }) => String(y)],
];

// Without a day nor a year, the «m» next to the hours are minutes.
const dayText = (letters: string, date: SheetDate["date"]): string =>
  /[dy]/.test(letters) || !letters.includes("h")
    ? parts
        .filter(([letter]) => letters.includes(letter))
        .map(([, text]) => text(date))
        .join("/")
    : "";

export const sheetDateText = ({ format, date }: SheetDate): string => {
  const letters = lettersOf(format);
  const time = letters.includes("h") ? `${two(date.H)}:${two(date.M)}` : "";
  return [dayText(letters, date), time].filter(Boolean).join(" ");
};
