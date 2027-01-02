// RF-LP-22 ADR-0067 §8: the numbers a person reads in a cell as the sheet's view shows it. On purpose it shares nothing with the
// engine's reading of amounts (readAmount): if one of the two is wrong, the other one says so.
export type Mark = "," | ".";

export interface ShownNumber {
  value: number;
  // How many decimals are seen.
  decimals: number;
}

// A piece of digits, its marks, and the digits after the last one.
interface Piece {
  digits: string;
  marks: Mark[];
  after: string;
}

const pieceOf = (digits: string): Piece => ({
  digits,
  marks: [...digits].filter((char): char is Mark => char === "," || char === "."),
  after: digits.slice(Math.max(digits.lastIndexOf(","), digits.lastIndexOf(".")) + 1),
});

const piecesIn = (text: string): Piece[] => (text.match(/\d[\d.,]*\d|\d/g) ?? []).map(pieceOf);

const otherOf = (mark: Mark): Mark => (mark === "," ? "." : ",");

// «1.234» and «1,234» may be two numbers each; «0,125» may not.
const isDoubtful = ({ digits, marks, after }: Piece): boolean =>
  marks.length === 1 && after.length === 3 && !digits.startsWith("0");

// Which mark its decimals have, when it can only be one; null: it does not say.
const decimalMark = (piece: Piece): Mark | null => {
  const { marks } = piece;
  const last = marks.at(-1);
  if (last === undefined || isDoubtful(piece)) return null;
  const isRepeated = marks.length > 1 && marks.every((mark) => mark === last);
  return isRepeated ? otherOf(last) : last;
};

const numberWith = ({ digits }: Piece, mark: Mark): ShownNumber => {
  const [whole, decimals = ""] = digits.replaceAll(otherOf(mark), "").split(mark) as [string, string?];
  return { value: Number(`${whole}.${decimals || "0"}`), decimals: decimals.length };
};

// The marks of decimals that the cells of a column can only have: two, and a doubtful one of it is nobody's.
export const marksIn = (texts: string[]): Set<Mark> =>
  new Set(texts.flatMap((text) => piecesIn(text).flatMap((piece) => decimalMark(piece) ?? [])));

// marks: what the rest of its column says; nothing: as in Argentina.
export const shownNumbers = (text: string, marks: Set<Mark>): ShownNumber[] =>
  piecesIn(text).flatMap((piece) => {
    const own = decimalMark(piece);
    if (own) return [numberWith(piece, own)];
    if (piece.marks.length && marks.size > 1) return [];
    return [numberWith(piece, [...marks][0] ?? ",")];
  });
