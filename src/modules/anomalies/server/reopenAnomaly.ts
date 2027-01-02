// What had closed by itself opens again when that is undone (ADR-0052 §3): the one of that key, of a once kind, which would never open
// another. One a person reviewed stays reviewed.
import type { Kysely } from "kysely";
import type { AnomalyKindDeclaration } from "../shared/types";
import type { AnomalyTables } from "./tables";

export const reopenAnomaly = async (
  db: Kysely<AnomalyTables>,
  { kind, key }: { kind: AnomalyKindDeclaration; key: string },
): Promise<void> => {
  await db.updateTable("anomaly").set({ closed_at: null }).where("key", "=", `${kind.id}:${key}`).execute();
};
