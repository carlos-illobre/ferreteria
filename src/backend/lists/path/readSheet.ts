// RNF-30 ADR-0067 §7 §8: a sheet of Planillas read in the process apart with the recipes there are or, if its own is being written, with
// its draft; against what is in force.
import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { SheetJobAnswer } from "../apart/jobTypes";
import { readApart } from "../apart/readApart";
import { inForceLists } from "../inForceLists";
import { keptReading } from "../otherReader/keptReading";
import { otherReading, type OtherReading } from "../otherReader/otherReading";
import { currentRecipes } from "../recipeStore";
import { isComparing } from "../settle/causeTypes";
import type { InForce } from "../settle/inForce";
import type { Draft, PathRun, PathWork, SheetRow } from "./pathTypes";

export interface SheetRead {
  answer: SheetJobAnswer;
  // Why the second program could not open it; null: it did.
  unopened: Extract<OtherReading, { kind: "failed" }> | null;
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

const importOf = (inForce: Record<string, InForce>, supplier: string | null): string | null =>
  inForce[supplier ?? ""]?.importId ?? null;

// What was said comparing with a list that is no longer in force is asked again, against the one there is.
const forgetOthers = (work: PathWork, inForce: Record<string, InForce>): void => {
  const now = importOf(inForce, work.readAs);
  if (work.against === now) return;
  work.rulings = work.rulings.filter(({ kind }) => !isComparing(kind));
};

export const readSheet = async (run: PathRun): Promise<SheetRead> => {
  const { db, filesDir, sheet, work } = run;
  const [bytes, { file_kind: kind, file_hash: hash }] = [await bytesOf(filesDir, sheet), sheet];
  const other = await keptReading(hash, () => otherReading(bytes, kind));
  const inForce = await inForceLists(db);
  forgetOthers(work, inForce);
  const recipes = work.draft ? [draftRecipe(work.draft, run)] : await currentRecipes(db);
  const answer = await readApart(bytes, kind, {
    ...{ fileName: sheet.file_name, recipes, inForce, rulings: work.rulings },
    ...{ isByReader: work.isByReader, isDraft: work.draft !== null, other },
  });
  if (answer.kind === "read") work.against = importOf(inForce, answer.sheet.supplier);
  return { answer, unopened: other.kind === "failed" ? other : null, inForce };
};
