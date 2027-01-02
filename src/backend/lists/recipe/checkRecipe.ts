// ADR-0067 §1: a recipe is used only after this: it has the shape of one, and what it names exists. The mistakes say where and
// what, for whoever wrote it to correct it.
import * as v from "valibot";
import { RecipeError } from "./recipeError";
import { recipeSchema } from "./recipeSchema";
import type { Recipe, RecipeTable } from "./recipeTypes";

// The keys whose entries have names of the recipe's own: a group called «lookup» is a name, not a source.
const namedEntries = ["set", "with", "values", "map", "lookups"];
// A recipe nests a few levels: one of thousands is an attack on whoever goes over it.
const mostDepth = 40;
const mostMistakes = 20;

type Visit = (node: Record<string, unknown>) => void;

// Every object of the recipe that is no list of names.
const isNamed = (node: object, key: string): boolean => Array.isArray(node) || namedEntries.includes(key);
const isObject = (node: unknown): node is object => typeof node === "object" && node !== null;
const eachObject = (node: unknown, key: string, visit: Visit): void => {
  if (!isObject(node)) return;
  const isOfTheLanguage = !isNamed(node, key);
  if (isOfTheLanguage) visit(node as Record<string, unknown>);
  for (const [name, child] of Object.entries(node)) eachObject(child, isOfTheLanguage ? name : "", visit);
};

const isTooDeep = (node: unknown, left: number): boolean =>
  isObject(node) && (left === 0 || Object.values(node).some((child) => isTooDeep(child, left - 1)));

const groupNames = ({ groups = [] }: RecipeTable): string[] => groups.flatMap(({ set }) => Object.keys(set));

// The groups and the tables consulted that do not exist. A table that is consulted consults no other.
const missingNames = (
  table: RecipeTable,
  where: string,
  lookups: NonNullable<Recipe["lookups"]>,
): string[] => {
  const names = new Set(groupNames(table));
  const known = new Set(
    Object.entries(lookups).flatMap(([name, { values }]) =>
      Object.keys(values).map((value) => JSON.stringify([name, value])),
    ),
  );
  const mistakes: string[] = [];
  eachObject(table, "", ({ group, lookup, value }) => {
    if (typeof group === "string" && !names.has(group))
      mistakes.push(`${where}: ningún «groups[].set» define «${group}».`);
    if (typeof lookup === "string" && !known.has(JSON.stringify([lookup, value])))
      mistakes.push(`${where}: no existe «${String(value)}» en lookups.${lookup}.`);
  });
  return mistakes;
};

const nameMistakes = ({ blocks, lookups = {} }: Recipe): string[] => [
  ...blocks.flatMap((block, index) => missingNames(block, `blocks.${index}`, lookups)),
  ...Object.entries(lookups).flatMap(([name, table]) => missingNames(table, `lookups.${name}`, {})),
];

interface Mistake {
  at: string[];
  message: string;
}

// Of a datum that may have several shapes, what fails deeper is what whoever wrote it meant.
const meantBy = ({ path, issues, message }: v.BaseIssue<unknown>, before: string[]): Mistake => {
  const at = [...before, ...(path ?? []).map(({ key }) => String(key))];
  return (issues ?? [])
    .map((issue) => meantBy(issue, at))
    .reduce((best, one) => (one.at.length > best.at.length ? one : best), { at, message });
};

const shapeMistake = (issue: v.BaseIssue<unknown>): string => {
  const { at, message } = meantBy(issue, ["receta"]);
  return `${at.join(".")}: ${message}`;
};

const fail = (mistakes: string[]): never => {
  throw new RecipeError(`La receta no sirve:\n- ${mistakes.slice(0, mostMistakes).join("\n- ")}`);
};

export const checkRecipe = (given: unknown): Recipe => {
  if (isTooDeep(given, mostDepth)) return fail(["Tiene demasiados niveles."]);
  const { success, output, issues } = v.safeParse(recipeSchema, given);
  if (!success) return fail(issues.map(shapeMistake));
  const mistakes = nameMistakes(output);
  return mistakes.length ? fail(mistakes) : output;
};
