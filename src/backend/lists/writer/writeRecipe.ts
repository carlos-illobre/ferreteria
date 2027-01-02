// RF-LP-02 ADR-0067 §9: one recipe written by the AI for a sheet: it is run over the whole of it and what fails goes back to the AI, a few
// times. Two of them are written apart: neither knows of the other, so a mistake of one shows as a difference (RF-LP-21).
import type { StartContext } from "@backend/app/featureModules";
import type { SheetFileKind } from "@backend/app/sheetApart";
import { askWriter } from "@backend/reading/askWriter";
import type { WriterInUse } from "@backend/reading/writerInUse";
import type { ReadSheet } from "../apart/jobTypes";
import { readApart } from "../apart/readApart";
import type { Recipe } from "../recipe/recipeTypes";
import type { Telling } from "../recipeStore";
import { recipeGuide } from "./recipeGuide";
import { readAnswer, writerSchema, type WriterDoubt } from "./writerAnswer";

export const writerLimits = {
  // Answers for each of the two recipes.
  tries: 3,
  // Answers for one sheet, whatever is asked again.
  calls: 14,
};

export interface SheetToWrite {
  bytes: Uint8Array;
  kind: SheetFileKind;
  fileName: string;
  // The sheet as the AI gets it (writerSample).
  sample: string;
  told: Telling[];
  // Why the one before does not do, if there was one.
  fault: string | null;
}

export type WrittenRecipe =
  | { kind: "written"; recipe: Recipe; doubts: WriterDoubt[]; calls: number }
  // The sheet can not be read, in words; or no try was good.
  | { kind: "cannot"; why: string; calls: number }
  | { kind: "noGood"; calls: number }
  // To try again later.
  | { kind: "overCap" | "noAnswer"; calls: number };

const toldText = (told: Telling[]): string[] =>
  told.length
    ? [
        "# Lo que ya contestó la gente de la ferretería (vale más que lo que parezca en la planilla)",
        ...told.map(({ asked, answered }) => `- ${asked} → ${answered}`),
      ]
    : [];

const askText = ({ sample, told }: SheetToWrite, [before, fault]: [Recipe | null, string | null]): string =>
  [
    "# La planilla (algunas de sus filas, con su número; los datos de contacto están cambiados)",
    sample,
    ...toldText(told),
    ...(before ? ["# La receta que escribiste antes", JSON.stringify(before)] : []),
    ...(fault ? ["# Lo que falló al usarla con la planilla entera: corregilo", fault] : []),
  ].join("\n\n");

const mostExamples = 12;

const faultsOf = ({ unread, left, products }: ReadSheet): string | null => {
  const lines = [
    ...unread
      .slice(0, mostExamples)
      .map(({ sheet, row, reason }) => `- Fila ${row} de «${sheet}»: ${reason}`),
    ...left
      .slice(0, mostExamples)
      .map(
        ({ sheet, row, cells }) =>
          `- Fila ${row} de «${sheet}», que nadie leyó: ${cells.join(" · ").slice(0, 200)}`,
      ),
  ];
  if (!lines.length) return null;
  const totals = `Leyó ${products.length} productos; ${unread.length} filas no se pudieron leer y ${left.length} quedaron afuera.`;
  return [totals, "Las que no son productos, o no tienen precio de verdad, están bien así:", ...lines].join(
    "\n",
  );
};

// What the recipe does with the whole sheet; null: nothing to correct.
const tryOut = async (
  { bytes, kind, fileName }: SheetToWrite,
  recipe: Recipe,
): Promise<{ isReading: boolean; fault: string | null }> => {
  const draft = { id: null, formatId: "draft", recipe, second: recipe, rulings: [] };
  const input = { fileName, recipes: [draft], inForce: {}, rulings: [], isByReader: false, isDraft: true };
  const answer = await readApart(bytes, kind, input);
  if (answer.kind !== "read")
    return { isReading: false, fault: answer.kind === "none" ? answer.fault : "No se pudo leer." };
  return { isReading: true, fault: faultsOf(answer.sheet) };
};

interface Trying {
  before: Recipe | null;
  fault: string | null;
  // The last one that reads something.
  good: { recipe: Recipe; doubts: WriterDoubt[] } | null;
}

export const writeRecipe = async (
  run: StartContext,
  writer: WriterInUse,
  sheet: SheetToWrite,
): Promise<WrittenRecipe> => {
  const trying: Trying = { before: null, fault: sheet.fault, good: null };
  for (let calls = 1; calls <= writerLimits.tries; calls += 1) {
    const text = askText(sheet, [trying.before, trying.fault]);
    const said = await askWriter(run, writer, { rules: recipeGuide, text, schema: writerSchema });
    if (said.kind !== "answered") {
      if (trying.good) break;
      return { kind: said.kind, calls };
    }
    const answer = readAnswer(said.output);
    if (answer.kind === "cannot") return { kind: "cannot", why: answer.why, calls };
    if (answer.kind === "wrong") {
      trying.fault = answer.fault;
      continue;
    }
    const { recipe, doubts } = answer;
    const { isReading, fault } = await tryOut(sheet, recipe);
    if (isReading) trying.good = { recipe, doubts };
    if (isReading && !fault) return { kind: "written", recipe, doubts, calls };
    Object.assign(trying, { before: recipe, fault });
  }
  const calls = writerLimits.tries;
  return trying.good ? { kind: "written", ...trying.good, calls } : { kind: "noGood", calls };
};
