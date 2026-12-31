// RF-EM-04: where a text written over a picture goes: in as many lines as it needs, and whole inside the picture.
import type { PictureSpot, TextMark } from "./drawing";
import type { PictureSize } from "./pictureFit";

export interface TextBox extends PictureSpot, PictureSize {
  lines: string[];
  fontSize: number;
  lineHeight: number;
}

// How wide a text is, in the picture's dots, with letters of that size.
export type WidthOf = (text: string, fontSize: number) => number;

const letterTimes = 4.5;
const lineTimes = 1.25;

type Fits = (text: string) => boolean;

// A word wider than the picture is cut where it no longer fits.
const cutWord = (word: string, fits: Fits): string[] => {
  const parts = [""];
  for (const letter of word) {
    const longer = `${parts.at(-1)}${letter}`;
    if (longer === letter || fits(longer)) parts[parts.length - 1] = longer;
    else parts.push(letter);
  }
  return parts;
};

const linesOf = (text: string, fits: Fits): string[] => {
  const lines: string[] = [];
  for (const word of text.split(" ")) {
    const last = lines.at(-1);
    if (last !== undefined && fits(`${last} ${word}`)) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(...cutWord(word, fits));
  }
  return lines;
};

const inside = (start: number, length: number, most: number): number =>
  Math.max(0, Math.min(start, most - length));

export const textLineHeight = (size: number): number => size * letterTimes * lineTimes;

export const textBox = (
  { at, text, size }: Omit<TextMark, "kind">,
  picture: PictureSize,
  widthOf: WidthOf,
): TextBox => {
  const fontSize = size * letterTimes;
  const lineHeight = textLineHeight(size);
  const lines = linesOf(text, (line) => widthOf(line, fontSize) <= picture.width);
  // Empty, there is room for the cursor.
  const width = Math.min(
    picture.width,
    Math.max(fontSize / 2, ...lines.map((line) => widthOf(line, fontSize))),
  );
  const height = lines.length * lineHeight;
  const [x, y] = [inside(at.x, width, picture.width), inside(at.y, height, picture.height)];
  return { x, y, width, height, lines, fontSize, lineHeight };
};
