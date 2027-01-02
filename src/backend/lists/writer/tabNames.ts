// RNF-22 ADR-0067 §9: the names of the tabs and of the file, as the AI gets them: one may be called as a person. Only the usual words of a list go; any
// other tab goes by its number, and what the AI writes of it gets its own name back.
import { foldText } from "../recipe/foldText";

const known = new Set(
  "lista listas precio precios de del con sin mas iva neto netos final finales mayorista minorista gremio publico oferta ofertas vigente vigentes cambios hoja sheet principal productos articulos enero febrero marzo abril mayo junio julio agosto septiembre setiembre octubre noviembre diciembre xlsx xls csv incluye incluido".split(
    " ",
  ),
);

const partsOf = (name: string): string[] => Array.from(name.matchAll(/\p{L}+|\P{L}+/gu), ([part]) => part);
// A day, or a run of digits: one longer than a year is a phone.
const digitRun = /(?<!\d)(?:\d{1,2}[\s._-]\d{1,2}[\s._-]\d{2,4}|20\d{6})(?!\d)|(\d[\d\s.()_-]*\d)/g;
const mostDigits = 6;
const withoutPhones = (name: string): string =>
  name.replace(digitRun, (found, run?: string) =>
    run && run.replace(/\D/g, "").length > mostDigits ? "…" : found,
  );

const isKnown = (part: string): boolean => !/^\p{L}/u.test(part) || known.has(foldText(part));
const isPlain = (name: string): boolean => withoutPhones(name) === name && partsOf(name).every(isKnown);

export const plainFileName = (name: string): string =>
  partsOf(withoutPhones(name))
    .map((part) => (isKnown(part) ? part : "…"))
    .join("");

const aliasAt = (at: number): string => `Pestaña ${at + 1}`;

export interface TabNames {
  aliasOf: (name: string) => string;
  // In what the AI wrote: as plain text, or inside the JSON of a recipe.
  withNames: (text: string, isJson?: boolean) => string;
  // Wherever it is quoted: in a recipe, or in an explanation.
  withAliases: (text: string) => string;
}

const inJson = (text: string): string => JSON.stringify(text).slice(1, -1);

export const tabNames = (names: string[]): TabNames => {
  const aliases = new Map(names.map((name, at) => [name, isPlain(name) ? name : aliasAt(at)]));
  const real = new Map([...aliases].map(([name, alias]) => [alias, name]));
  return {
    aliasOf: (name) => aliases.get(name) ?? "",
    withNames: (text, isJson = false) =>
      text.replace(/Pestaña \d+/g, (alias) => {
        const name = real.get(alias) ?? alias;
        return isJson ? inJson(name) : name;
      }),
    withAliases: (text) =>
      [...aliases]
        .filter(([name, alias]) => name !== alias)
        .reduce(
          (all, [name, alias]) =>
            all.replaceAll(`"${inJson(name)}"`, `"${alias}"`).replaceAll(`«${name}»`, `«${alias}»`),
          text,
        ),
  };
};
