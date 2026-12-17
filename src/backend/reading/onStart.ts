// RF-GE-07, ADR-0026 §2: at start, the photos of readings abandoned more than 7 days ago are deleted.
import type { StartContext } from "@backend/app/featureModules";
import { deleteAbandoned } from "./deleteAbandoned";

export const onStart = async ({ db, clock, filesDir }: StartContext): Promise<void> =>
  deleteAbandoned(db, filesDir, clock());
