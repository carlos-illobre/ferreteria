// CU-13, RF-CO-08: how the notices name a line («llave», «Suprabond») and its gender («Llegaron 5 llaves de 6
// pedidas»), and the provisional product's name made from the text read («PINZA PICO LORO» → «Pinza pico loro»).
export interface LineName {
  shortName: string;
  isFeminine: boolean;
}

// Spanish nouns ending so are mostly feminine («cinta», «unión», «unidad»); a few others of a hardware store too.
const FEMININE = /(a|ión|dad|umbre)$/;
const FEMININE_WORDS = new Set(["llave", "base", "fuente", "red", "pared", "cruz", "luz", "nuez"]);

export const lineName = (name: string, brand: string | null): LineName => {
  const [first = ""] = name.trim().split(/\s+/);
  if (brand !== null && first.toLowerCase() === brand.toLowerCase())
    return { shortName: first, isFeminine: false };
  const word = first.toLowerCase();
  return { shortName: word, isFeminine: FEMININE.test(word) || FEMININE_WORDS.has(word) };
};

// A note printed in capitals is put in sentence case; one that already has small letters keeps them («2x16 A»).
export const provisionalName = (readText: string): string => {
  const text = readText.trim().replace(/\s+/g, " ");
  const tidy = text === text.toUpperCase() ? text.toLowerCase() : text;
  return tidy.charAt(0).toUpperCase() + tidy.slice(1);
};
