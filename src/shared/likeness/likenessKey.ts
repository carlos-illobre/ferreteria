// RF-VE-17: what a written text is remembered by: the same for «torn. 8x50», «Tornillos 8 x 50» and «TORNILLO 8×50».
import { readLikeness } from "./readLikeness";

export const likenessKey = (text: string): string => {
  const { words, measures } = readLikeness(text);
  const said = measures.map(
    ({ value, kind, isJoined }) => `${isJoined ? "x " : ""}${value}${kind ? ` ${kind}` : ""}`,
  );
  return [...words.map(({ word }) => word), ...said].join(" ");
};
