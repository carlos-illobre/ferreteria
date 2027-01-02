// RNF-30 ADR-0067 §7 §8: a sheet of Planillas read in the process apart with the recipes there are or, if its own is being written, with
// its draft; against what is in force.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { SheetJobAnswer } from "../apart/jobTypes";
import { readApart } from "../apart/readApart";
import { inForceLists } from "../inForceLists";
import { currentRecipes } from "../recipeStore";
import type { InForce } from "../settle/inForce";
import type { Draft, PathRun, PathWork, SheetRow } from "./pathTypes";

export interface SheetRead {
  answer: SheetJobAnswer;
  inForce: Record<string, InForce>;
}

export const bytesOf = (filesDir: string, { file_hash, file_kind }: SheetRow): Promise<Uint8Array> =>
  readFile(join(filesDir, `${file_hash}.${file_kind}`));

// A format of its own, or the one written again.
export const formatOf = ({ redoOf }: PathWork, { id }: SheetRow): string => redoOf ?? `sheet-${id}`;

const draftRecipe = ({ recipe, second }: Draft, { work, sheet }: PathRun) => {
  // Nobody reads with a draft before its supplier is known.
  const supplier = work.supplier as string;
  return {
    ...{ id: null, formatId: formatOf(work, sheet), rulings: [] },
    ...{ recipe: { ...recipe, supplier }, second: { ...second, supplier } },
  };
};

export const readSheet = async (run: PathRun): Promise<SheetRead> => {
  const { db, filesDir, sheet, work } = run;
  const inForce = await inForceLists(db);
  const recipes = work.draft ? [draftRecipe(work.draft, run)] : await currentRecipes(db);
  const answer = await readApart(await bytesOf(filesDir, sheet), sheet.file_kind, {
    ...{ fileName: sheet.file_name, recipes, inForce, rulings: work.rulings },
    ...{ isByReader: work.isByReader, isDraft: work.draft !== null },
  });
  return { answer, inForce };
};
