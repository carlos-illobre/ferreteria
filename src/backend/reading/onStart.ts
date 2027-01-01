// RF-GE-07, ADR-0026 §2: at start, the photos of readings abandoned more than 7 days ago are deleted; while no model is
// chosen, the notice that the 20 examples are in, once (RF-GE-10, ADR-0052 §2). And the photos that were being read when the server
// died may be read again (ADR-0034 §5): reading one twice writes nothing twice; of a sale or a payment nobody knows, so theirs stay.
import type { StartContext } from "@backend/app/featureModules";
import { releaseUnanswered } from "@modules/request-guard/server/releaseUnanswered";
import { deleteAbandoned } from "./deleteAbandoned";
import { examplesNotice } from "./examplesNotice";
import { readerInUse } from "./readerInUse";
import { readerRoutes } from "./readerRoutes";

export const onStart = async (start: StartContext): Promise<void> => {
  const { db, clock, filesDir } = start;
  await releaseUnanswered(db, Object.values(readerRoutes));
  await deleteAbandoned(db, filesDir, clock());
  if ((await readerInUse(start)) === "notChosen") await examplesNotice(db, clock());
};
