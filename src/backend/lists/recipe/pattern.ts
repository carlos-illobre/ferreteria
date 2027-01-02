// ADR-0067 §1: a pattern is a text with gaps («x {u:integer} un»), never a regular expression. Here it is cut in its tokens.
import { cellText } from "../cellText";
import { foldText } from "./foldText";
import { RecipeError } from "./recipeError";

const gapTypes = ["number", "integer", "chain", "date", "word", "text", "words"] as const;
type GapType = (typeof gapTypes)[number];

// any: {*}, whatever, also nothing.
export type Token =
  | { type: "literal"; text: string }
  | { type: "space" | "any"; name?: undefined }
  | { type: GapType; name?: string };

const isGapType = (type: string | undefined): type is GapType => gapTypes.some((known) => known === type);

const nameless: Record<string, Token> = { "{*}": { type: "any" }, "{words}": { type: "words" } };

const gapOf = (part: string, pattern: string): Token => {
  const known = nameless[part];
  if (known) return known;
  const [, name, type] = /^\{([a-z][a-zA-Z0-9]*):([a-z]+)\}$/.exec(part) ?? [];
  if (name === undefined || !isGapType(type))
    throw new RecipeError(
      `El hueco «${part}» del patrón «${pattern}» no existe. Valen {*}, {words} y {nombre:tipo} con tipo ${gapTypes.join(", ")}.`,
    );
  return { type, name };
};

const tokenOf = (part: string, pattern: string): Token => {
  if (part === " ") return { type: "space" };
  if (/^\{.*\}$/.test(part)) return gapOf(part, pattern);
  if (/[{}]/.test(part)) throw new RecipeError(`Al patrón «${pattern}» le falta o le sobra una llave.`);
  return { type: "literal", text: foldText(part) };
};

export const gapNames = (tokens: Token[]): string[] =>
  tokens.flatMap((token) => ("name" in token && token.name !== undefined ? [token.name] : []));

const compile = (pattern: string): Token[] => {
  const parts = cellText(pattern)
    .split(/(\{[^{}]*\}| )/)
    .filter(Boolean);
  const tokens = parts.map((part) => tokenOf(part, pattern));
  if (!tokens.length) throw new RecipeError("Hay un patrón vacío.");
  const names = gapNames(tokens);
  if (new Set(names).size < names.length)
    throw new RecipeError(`El patrón «${pattern}» repite el nombre de un hueco.`);
  return tokens;
};

// A recipe has a few dozen patterns, and each one is looked for in thousands of cells.
const mostKept = 5000;
const compiled = new Map<string, Token[]>();

export const patternTokens = (pattern: string): Token[] => {
  const known = compiled.get(pattern);
  if (known) return known;
  const tokens = compile(pattern);
  if (compiled.size >= mostKept) compiled.clear();
  compiled.set(pattern, tokens);
  return tokens;
};

// What is wrong with a pattern, for who wrote it; null: nothing.
export const patternMistake = (written: string): string | null => {
  try {
    patternTokens(written);
    return null;
  } catch (error) {
    return (error as RecipeError).message;
  }
};
