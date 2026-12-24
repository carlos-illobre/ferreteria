// RF-GE-07, ADR-0026 §2: at start, the photos of readings abandoned more than 7 days ago are deleted; with a
// provider chosen, the examples for the AI test too (RF-GE-10, ADR-0034 §1); without one, the notice that the 20 are in,
// once (ADR-0052 §2).
import type { StartContext } from "@backend/app/featureModules";
import { deleteAbandoned } from "./deleteAbandoned";
import { deleteExamples } from "./deleteExamples";
import { examplesNotice } from "./examplesNotice";
import { isReaderChosen } from "./reader";

export const onStart = async ({ db, clock, filesDir }: StartContext): Promise<void> => {
  await deleteAbandoned(db, filesDir, clock());
  if (isReaderChosen()) await deleteExamples(db, filesDir);
  else await examplesNotice(db, clock());
};
