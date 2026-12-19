// RF-GE-07, ADR-0026 §2: at start, the photos of readings abandoned more than 7 days ago are deleted; with a
// provider chosen, the examples for the AI test too (RF-GE-10, ADR-0034 §1).
import type { StartContext } from "@backend/app/featureModules";
import { deleteAbandoned } from "./deleteAbandoned";
import { deleteExamples } from "./deleteExamples";
import { isReaderChosen } from "./reader";

export const onStart = async ({ db, clock, filesDir }: StartContext): Promise<void> => {
  await deleteAbandoned(db, filesDir, clock());
  if (isReaderChosen()) await deleteExamples(db, filesDir, clock());
};
