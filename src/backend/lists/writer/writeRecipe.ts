// RF-LP-02 ADR-0067 §9: one recipe written by the AI for a sheet: it is run over the whole of it and what fails goes back to the AI, a few
// times. Two of them are written apart: neither knows of the other, so a mistake of one shows as a difference (RF-LP-21).
import type { StartContext } from "@backend/app/featureModules";
import type { SheetFileKind } from "@backend/app/sheetApart";
import { askWriter } from "@backend/reading/askWriter";
import type { WriterInUse } from "@backend/reading/writerInUse";
import type { ReadSheet, SheetJobAnswer } from "../apart/jobTypes";
import { readApart } from "../apart/readApart";
import type { Recipe } from "../recipe/recipeTypes";
import type { Telling } from "../recipeStore";
import { recipeGuide } from "./recipeGuide";
import { tabNames } from "./tabNames";
import { writerAsk, type Fault } from "./writerAsk";
import type { WriterSample } from "./writerSample";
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
  sample: WriterSample;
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

const faultOf = (sheet: ReadSheet): Fault | null =>
  sheet.unread.length + sheet.left.length > 0 ? sheet : null;

const whyNot = (answer: SheetJobAnswer): string =>
  (answer.kind === "none" && answer.fault) || "No se pudo leer.";

// What the recipe does with the whole sheet; null: nothing to correct.
const tryOut = async (
  { bytes, kind, fileName }: SheetToWrite,
  recipe: Recipe,
): Promise<{ isReading: boolean; fault: Fault | null }> => {
  const draft = { id: null, formatId: "draft", recipe, second: recipe, rulings: [] };
  const input = {
    fileName,
    recipes: [draft],
    inForce: {},
    rulings: [],
    isByReader: false,
    isDraft: true,
    other: null,
  };
  const answer = await readApart(bytes, kind, input);
  if (answer.kind !== "read") return { isReading: false, fault: whyNot(answer) };
  return { isReading: true, fault: faultOf(answer.sheet) };
};

interface Trying {
  before: Recipe | null;
  fault: Fault | null;
  // The last one that reads something.
  good: { recipe: Recipe; doubts: WriterDoubt[] } | null;
}

type WithoutCalls<Kind> = Kind extends unknown ? Omit<Kind, "calls"> : never;
type Ended = WithoutCalls<WrittenRecipe>;

const goodOr = ({ good }: Trying, other: Ended): Ended => (good ? { kind: "written", ...good } : other);

const tryWritten = async (
  { recipe, doubts }: NonNullable<Trying["good"]>,
  [sheet, trying]: [SheetToWrite, Trying],
): Promise<Ended | null> => {
  const { isReading, fault } = await tryOut(sheet, recipe);
  Object.assign(trying, { before: recipe, fault });
  if (isReading) trying.good = { recipe, doubts };
  return fault === null ? { kind: "written", recipe, doubts } : null;
};

// One answer of the AI, tried with the whole sheet; null: it is asked again, with what failed.
const tryOnce = async (
  run: StartContext,
  writer: WriterInUse,
  [sheet, trying]: [SheetToWrite, Trying],
): Promise<Ended | null> => {
  const { sample, told } = sheet;
  const text = writerAsk({ sample, told, before: trying.before, fault: trying.fault });
  const said = await askWriter(run, writer, { rules: recipeGuide, text, schema: writerSchema });
  if (said.kind !== "answered") return goodOr(trying, { kind: said.kind });
  const answer = readAnswer(said.output, tabNames(sample.tabs));
  if (answer.kind === "cannot") return answer;
  if (answer.kind === "wrong") {
    trying.fault = answer.fault;
    return null;
  }
  return tryWritten(answer, [sheet, trying]);
};

export const writeRecipe = async (
  run: StartContext,
  writer: WriterInUse,
  sheet: SheetToWrite,
): Promise<WrittenRecipe> => {
  const trying: Trying = { before: null, fault: sheet.fault, good: null };
  for (let calls = 1; calls <= writerLimits.tries; calls += 1) {
    const ended = await tryOnce(run, writer, [sheet, trying]);
    if (ended) return { ...ended, calls };
  }
  return { ...goodOr(trying, { kind: "noGood" }), calls: writerLimits.tries };
};
