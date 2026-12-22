// How many anomalies a person sees open (ADR-0052 §1, RF-AN-04): the menu's count and the host's reports. Only the
// kinds whose permission they hold; neither reviewed nor closed.
import type { Kysely } from "kysely";
import type { AnomalyViewer } from "../shared/types";
import { visibleKinds } from "../shared/visibleKinds";
import type { AnomalySetup } from "./anomalySetup";
import type { AnomalyTables } from "./tables";

export const countOpen = async (
  db: Kysely<AnomalyTables>,
  setup: AnomalySetup,
  viewer: AnomalyViewer,
): Promise<number> => {
  const kinds = visibleKinds(setup.kinds, viewer).map(({ id }) => id);
  if (kinds.length === 0) return 0;
  const { open } = await db
    .selectFrom("anomaly")
    .select((eb) => eb.fn.countAll<number | string>().as("open"))
    .where("type", "in", kinds)
    .where("closed_at", "is", null)
    .where("reviewed_at", "is", null)
    .executeTakeFirstOrThrow();
  // PostgreSQL answers counts as text.
  return Number(open);
};
