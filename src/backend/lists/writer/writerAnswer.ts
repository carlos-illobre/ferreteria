// ADR-0067 §9: what the AI that writes the recipes answers. The recipe comes as a text: no provider's schema takes its free names
// (groups, lookups). All of it is checked before it is used, and nothing of it is ever run.
import * as v from "valibot";
import type { JsonSchema } from "@backend/reading/documentAsks";
import { checkRecipe } from "../recipe/checkRecipe";
import { RecipeError } from "../recipe/recipeError";
import type { TabNames } from "./tabNames";
import type { Recipe } from "../recipe/recipeTypes";

// A doubt of the AI, for a person.
export interface WriterDoubt {
  ask: string;
  why: string;
  // Where it is seen; row null: nowhere.
  sheet: string;
  row: number | null;
  options: string[];
}

export const mostDoubts = 3;

const text = (description: string): JsonSchema => ({ type: "string", description });
const object = (properties: Record<string, JsonSchema>): JsonSchema => ({
  ...{ type: "object", properties, required: Object.keys(properties), additionalProperties: false },
});

export const writerSchema: JsonSchema = object({
  receta: text("La receta entera, un JSON como texto; vacía si no se puede leer."),
  preguntas: {
    type: "array",
    description: "Lo que no se puede saber y cambia lo que se paga; vacío si no hay dudas.",
    items: object({
      pregunta: text("Corta, para alguien del mostrador."),
      porQue: text("Por qué hace falta saberlo."),
      hoja: text("El nombre de la hoja donde se ve."),
      fila: {
        type: ["number", "null"],
        description: "El número de la fila donde se ve, como en la planilla.",
      },
      opciones: { type: "array", description: "De dos a cinco, sacadas de la planilla.", items: text("") },
    }),
  },
  noSePuede: { type: ["string", "null"], description: "Por qué no se puede leer; null si se puede." },
});

const short = (most: number) =>
  v.pipe(
    v.string(),
    v.trim(),
    v.transform((said) => said.slice(0, most)),
  );
const answerSchema = v.object({
  receta: v.pipe(v.string(), v.maxLength(200_000)),
  preguntas: v.array(
    v.object({
      ...{ pregunta: short(200), porQue: short(300), hoja: short(255) },
      fila: v.nullable(v.pipe(v.number(), v.integer(), v.minValue(1))),
      opciones: v.array(short(120)),
    }),
  ),
  noSePuede: v.nullable(short(300)),
});

export type ReadAnswer =
  | { kind: "recipe"; recipe: Recipe; doubts: WriterDoubt[] }
  | { kind: "cannot"; why: string }
  // What is wrong, for the AI to correct it.
  | { kind: "wrong"; fault: string };

const recipeIn = (written: string): Recipe | string => {
  try {
    return checkRecipe(JSON.parse(written));
  } catch (error) {
    return error instanceof RecipeError ? error.message : "«receta» no es un JSON.";
  }
};

// names: the tabs it was told of by their number get their own again.
export const readAnswer = (output: unknown, names: TabNames): ReadAnswer => {
  const answer = v.safeParse(answerSchema, output);
  if (!answer.success) return { kind: "wrong", fault: "La respuesta no tiene la forma del esquema." };
  const { receta, preguntas, noSePuede } = answer.output;
  if (noSePuede) return { kind: "cannot", why: noSePuede };
  const recipe = recipeIn(names.withNames(receta, true));
  if (typeof recipe === "string") return { kind: "wrong", fault: recipe };
  const doubts = preguntas
    .filter(({ pregunta, opciones }) => pregunta && opciones.filter(Boolean).length > 1)
    .slice(0, mostDoubts)
    .map(({ pregunta, porQue, hoja, fila: row, opciones }) => ({
      ...{ ask: names.withNames(pregunta), why: names.withNames(porQue), sheet: names.withNames(hoja), row },
      options: [...new Set(opciones.filter(Boolean).map((one) => names.withNames(one)))].slice(0, 5),
    }));
  return { kind: "recipe", recipe, doubts };
};
