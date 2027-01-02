// ADR-0067 §1: two texts are the same whatever their capitals, accents and spaces.
import type { SheetCell } from "@backend/app/readBook";
import { cellText } from "../cellText";

// One character for each of the text, so a place in one is the same place in the other.
const foldChar = (char: string): string => {
  const plain = char.normalize("NFD").toLowerCase().charAt(0);
  return plain.length === char.length ? plain : char;
};

export const foldText = (text: string): string =>
  /^[ -~]*$/.test(text) ? text.toLowerCase() : Array.from(text, foldChar).join("");

export const foldCell = (cell: SheetCell | undefined): string => foldText(cellText(cell));
