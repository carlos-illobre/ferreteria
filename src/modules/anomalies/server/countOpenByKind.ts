// S5 SRV-10 (ADR-0052 §1, RF-AN-01, RF-AN-04): how many of each kind a person sees are open (neither reviewed nor
// closed), over the whole set: the screen's chips, while the list comes in pages. Kinds with none are left out.
import type { Kysely } from "kysely";
import type { AnomalyViewer } from "../shared/types";
import { visibleKinds } from "../shared/visibleKinds";
import type { AnomalySetup } from "./anomalySetup";
import type { AnomalyTables } from "./tables";

export const countOpenByKind = async (
  db: Kysely<AnomalyTables>,
  setup: AnomalySetup,
  viewer: AnomalyViewer,
): Promise<Record<string, number>> => {
  const kinds = visibleKinds(setup.kinds, viewer).map(({ id }) => id);
  if (kinds.length === 0) return {};
  const rows = await db
    .selectFrom("anomaly")
    .select(["type", (eb) => eb.fn.countAll<number | string>().as("open")])
    .where("type", "in", kinds)
    .where("closed_at", "is", null)
    .where("reviewed_at", "is", null)
    .groupBy("type")
    .orderBy("type")
    .execute();
  // PostgreSQL answers counts as text.
  return Object.fromEntries(rows.map(({ type, open }) => [type, Number(open)]));
};
