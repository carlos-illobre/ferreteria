// ADR-0067 §1, RNF-30: the pieces of a recipe, everything bounded: an AI writes it, so nothing it does not know goes through.
import * as v from "valibot";
import { gapNames, patternMistake, patternTokens } from "./pattern";
import type { ColumnRef, Rule, Source, TextTest, Texts } from "./recipeTypes";
import { textsOf } from "./testText";

const mostLetters = 200;
export const text = v.pipe(v.string(), v.minLength(1), v.maxLength(mostLetters));
export const bounded = <Item extends v.GenericSchema>(
  item: Item,
  most = 40,
): v.GenericSchema<v.InferOutput<Item>[]> => v.pipe(v.array(item), v.minLength(1), v.maxLength(most));
export const record = <Item extends v.GenericSchema>(
  item: Item,
  most = 30,
): v.GenericSchema<Record<string, v.InferOutput<Item>>> =>
  v.pipe(
    v.record(text, item),
    v.check((entries) => Object.keys(entries).length > 0, "Está vacío."),
    v.check((entries) => Object.keys(entries).length <= most, `Pasa de ${most}.`),
  );
const texts = v.union([text, bounded(text)]);
export const maybe = v.exactOptional;

export const pattern = v.pipe(
  text,
  v.rawCheck(({ dataset, addIssue }) => {
    const message = dataset.typed ? patternMistake(dataset.value) : null;
    if (message !== null) addIssue({ message });
  }),
);
const patterns = v.union([pattern, bounded(pattern)]);

const countIn = (given: object, names: readonly string[]): number =>
  names.filter((name) => name in given).length;
const hasOne = <Given extends object>(what: string, names: readonly string[]) =>
  v.check<Given, string>(
    (given) => countIn(given, names) === 1,
    `${what} lleva una sola de estas claves: ${names.join(", ")}.`,
  );
// What is taken from a pattern is one of its gaps.
const isTaken = (take: Texts | undefined, from: Texts | undefined): boolean => {
  const gaps = textsOf(from).flatMap((one) => gapNames(patternTokens(one)));
  return textsOf(take).every((name) => gaps.includes(name));
};
const takeMistake = "«take» pide un hueco que su patrón no tiene.";

export const textTest: v.GenericSchema<TextTest> = v.union([
  text,
  bounded(text),
  v.strictObject({
    startsWith: maybe(texts),
    endsWith: maybe(texts),
    contains: maybe(texts),
    pattern: maybe(patterns),
  }),
]);

const place = v.pipe(v.number(), v.integer(), v.minValue(1), v.maxValue(200));
const columnRef: v.GenericSchema<ColumnRef> = v.union([
  text,
  v.pipe(
    v.strictObject({
      title: maybe(textTest),
      under: maybe(textTest),
      nth: maybe(place),
      place: maybe(place),
    }),
    hasOne("Una columna", ["title", "place"]),
  ),
]);

export const source: v.GenericSchema<Source> = v.lazy(() => v.union([text, sourceSpec]));
export const rule: v.GenericSchema<Rule> = v.lazy(() => ruleSpec);

const gaps = v.union([text, v.pipe(v.array(text), v.maxLength(10))]);
const constant = v.union([v.pipe(v.string(), v.maxLength(mostLetters)), v.pipe(v.number(), v.finite())]);

const origins = [
  "column",
  "group",
  "lookup",
  "find",
  "firstOf",
  "join",
  "template",
  "packFromPrices",
  "constant",
  "sheetName",
];

const note = v.pipe(
  v.strictObject({ pattern, sheet: maybe(textTest), take: maybe(gaps) }),
  v.check(({ take, pattern: from }) => isTaken(take, from), takeMistake),
);

const templateGaps = (written: string): string[] =>
  [...written.matchAll(/\{([a-zA-Z0-9]+)(?::money)?\}/g)].map(([, name]) => name as string);
const template = v.pipe(
  v.strictObject({ text, with: record(source), when: maybe(rule) }),
  v.check(
    ({ text: written, with: parts }) => templateGaps(written).every((name) => Object.hasOwn(parts, name)),
    "A «with» le falta un hueco del texto.",
  ),
);

const sourceShape = v.strictObject({
  column: maybe(columnRef),
  fillDown: maybe(v.boolean()),
  optional: maybe(v.boolean()),
  group: maybe(text),
  lookup: maybe(text),
  by: maybe(source),
  value: maybe(text),
  find: maybe(note),
  firstOf: maybe(bounded(source, 10)),
  join: maybe(bounded(source, 10)),
  separator: maybe(v.pipe(v.string(), v.maxLength(20))),
  template: maybe(template),
  packFromPrices: maybe(v.strictObject({ pack: source, unit: source })),
  constant: maybe(constant),
  sheetName: maybe(v.literal(true)),
  extract: maybe(patterns),
  whole: maybe(v.boolean()),
  take: maybe(gaps),
  combine: maybe(v.picklist(["join", "multiply"])),
  remove: maybe(patterns),
  trim: maybe(v.pipe(v.string(), v.minLength(1), v.maxLength(20))),
  map: maybe(record(v.nullable(constant), mostLetters)),
  onlyMapped: maybe(v.boolean()),
});

const sourceSpec = v.pipe(
  sourceShape,
  hasOne("Una fuente", origins),
  v.check(({ take, extract }) => isTaken(take, extract), takeMistake),
);

const ruleShape = v.strictObject({
  all: maybe(bounded(rule, 10)),
  any: maybe(bounded(rule, 10)),
  not: maybe(rule),
  sheet: maybe(textTest),
  row: maybe(textTest),
  onlyFilled: maybe(bounded(columnRef, 10)),
  value: maybe(source),
  is: maybe(v.picklist(["empty", "filled", "number", "text"])),
  text: maybe(textTest),
  lessThan: maybe(source),
  greaterThan: maybe(source),
});

const ruleSpec = v.pipe(
  ruleShape,
  hasOne("Una condición", ["all", "any", "not", "sheet", "row", "onlyFilled", "value"]),
  v.check(
    (given) =>
      countIn(given, ["value"]) === 0 || countIn(given, ["is", "text", "lessThan", "greaterThan"]) > 0,
    "A «value» le falta «is», «text», «lessThan» o «greaterThan».",
  ),
);
