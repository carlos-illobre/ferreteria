// Every word typed is somewhere in the text, accents and case aside («llave 12» finds «Llave francesa 12"»). An empty
// query matches everything. `query` may come already split (the finder marks each word).
import { foldText } from "./foldText";

export const hasWords = (text: string, query: string | readonly string[]): boolean => {
  const folded = foldText(text);
  const words = typeof query === "string" ? foldText(query).split(/\s+/).filter(Boolean) : query;
  return words.every((word) => folded.includes(word));
};
