// RF-VE-17: what a written text is remembered by: every letter and number of it, for «llave T 10» is not «llave L 10». The same only
// with other case, accents or spaces, or a measure written another way: «caño 1/2 pulgada» is «Caño ½».
import { foldSearchText } from "../catalog/foldSearchText";
import { numberSign, replaceMeasures } from "./readMeasures";

export const likenessKey = (text: string): string =>
  // The N of «llave N 10» may be a letter: it stays said.
  replaceMeasures(foldSearchText(text).replace(numberSign, " № "), ({ value, kind, isBrand }) =>
    isBrand ? "3m" : `${value} ${kind ?? ""}`,
  )
    .replace(/[^\p{L}\p{N}×№+%]+/gu, " ")
    .trim();
