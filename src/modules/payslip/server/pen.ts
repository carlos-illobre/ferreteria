// ADR-0061 §5: what the receipt is drawn with, in points of an A4 sheet: text that never leaves its place, boxes and bars.
import { formatMoney } from "../shared/formatMoney";

type Doc = PDFKit.PDFDocument;
export type Weight = "regular" | "semibold" | "bold";
// Where: the corner and the width.
export type Spot = readonly [x: number, y: number, width: number];
export interface TextStyle {
  weight?: Weight;
  size?: number;
  color?: string;
  align?: "left" | "center" | "right";
  // There is another text right under it: it only gets smaller.
  isOneLine?: boolean;
}
export interface Pen {
  doc: Doc;
  text: (text: string, spot: Spot, style?: TextStyle) => void;
  box: (spot: Spot, height: number, fill?: string) => void;
  // A bar with a label and an amount.
  bar: (
    label: string,
    cents: number,
    at: { y: number; height: number; size: number; textAt: number },
  ) => void;
}

export const sheet = { left: 36, width: 523.28, bottom: 830 } as const;
export const inks = {
  ...{ text: "#1b1b1f", soft: "#5c5c66", line: "#b9b9c2" },
  ...{ heading: "#ececf1", total: "#dcdce4", stamp: "#b3261e" },
} as const;

const usualStyle = {
  weight: "regular",
  size: 7.2,
  color: inks.text,
  align: "left",
  isOneLine: false,
} as const;
const plain = { lineBreak: false, features: ["tnum"] } satisfies PDFKit.Mixins.TextOptions;
// Under this it is hard to read: a longer text goes in two lines.
const smallest = 5;

// In two, at the space nearest to the middle from there on; a single word stays whole.
const halvesOf = (words: string): string[] => {
  const middle = words.indexOf(" ", Math.floor(words.length / 2));
  return middle < 0 ? [words] : [words.slice(0, middle), words.slice(middle + 1)];
};

export const createPen = (doc: Doc): Pen => {
  // The size at which the words fit: nothing is ever cut.
  const fit = (words: string, width: number, size: number): number =>
    Math.min(size, (size * width) / Math.max(1, doc.fontSize(size).widthOfString(words, plain)));
  const text: Pen["text"] = (words, [x, y, width], given = {}) => {
    const { weight, size, color, align, isOneLine } = { ...usualStyle, ...given };
    doc.font(weight).fillColor(color);
    const fitted = fit(words, width, size);
    if (isOneLine || fitted >= smallest) {
      doc.fontSize(fitted).text(words, x, y, { ...plain, width, align });
      return;
    }
    halvesOf(words).forEach((half, line) => {
      const place = [x, y - 1 + line * (smallest + 1)] as const;
      doc.fontSize(fit(half, width, smallest)).text(half, ...place, { ...plain, width, align });
    });
  };
  const box: Pen["box"] = ([x, y, width], height, fill) => {
    if (fill) doc.rect(x, y, width, height).fill(fill);
    doc.lineWidth(0.5).rect(x, y, width, height).stroke(inks.line);
  };
  const bar: Pen["bar"] = (label, cents, { y, height, size, textAt }) => {
    const { left, width } = sheet;
    box([left, y, width], height, inks.total);
    text(label, [left + 6, y + textAt, width - 150], { weight: "bold", size });
    text(formatMoney(cents), [left + width - 156, y + textAt, 150], { weight: "bold", size, align: "right" });
  };
  return { doc, text, box, bar };
};
