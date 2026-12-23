// The name with the words typed in bold, so the eye finds why it matched.
import type { JSX } from "preact";
import { foldText } from "@modules/es-ar/shared/foldText";

export interface MarkedNameProps {
  name: string;
  words: string[];
}

// Which characters of the name are marked: the first match of each word typed.
const markedAt = (name: string, words: string[]): boolean[] => {
  const folded = foldText(name);
  const marks = Array.from({ length: name.length }, () => false);
  for (const word of words) {
    const at = folded.indexOf(word);
    if (at >= 0) marks.fill(true, at, at + word.length);
  }
  return marks;
};

export const MarkedName = ({ name, words }: MarkedNameProps): JSX.Element => {
  const marks = markedAt(name, words);
  const parts: { text: string; isMarked: boolean }[] = [];
  marks.forEach((isMarked, index) => {
    const last = parts.at(-1);
    if (last && last.isMarked === isMarked) last.text += name.charAt(index);
    else parts.push({ text: name.charAt(index), isMarked });
  });
  return (
    <>{parts.map((part, index) => (part.isMarked ? <mark key={index}>{part.text}</mark> : part.text))}</>
  );
};
