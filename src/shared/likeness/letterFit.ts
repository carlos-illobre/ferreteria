// RF-VE-16: how the letters written alone fit a product's: «llave T 10» is not «Llave L 10».
import type { Letters } from "./readLetters";

export type LetterFit = "same" | "unsaid" | "contradicted";

export const letterFit = (written: Letters, product: Letters): LetterFit => {
  const left = [...product.letters, ...product.joining];
  const take = (letter: string): boolean => {
    const at = left.indexOf(letter);
    if (at >= 0) left.splice(at, 1);
    return at >= 0;
  };
  const isMissing = written.letters.filter((letter) => !take(letter)).length > 0;
  const isOther = left.some((letter) => product.letters.includes(letter));
  if (isMissing) return isOther ? "contradicted" : "unsaid";
  // «ramal y pvc», against a «Ramal T PVC».
  const mayBeOther = written.joining.filter((letter) => !take(letter)).length > 0 && isOther;
  return mayBeOther ? "contradicted" : "same";
};
