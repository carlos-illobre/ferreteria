// Whom or what entries touched, as Actividad shows them (ADR-0050 §1.2 and §8, RF-AU-19): the kind in words, the name
// then and the name of today, read once per kind for every entry of a page. A customer or a supplier has only today's
// (none when it was deleted: «Cliente borrado»); a renamed role or product shows both («(hoy: …)»).
import type { Kysely } from "kysely";
import type { AuditTarget } from "@modules/audit/shared/types";
import type { ActivityTarget } from "@shared/audit/types";
import type { Database } from "@backend/db/schema";
import { targetKinds, type TargetKind } from "./targetKinds";

type Today = NonNullable<TargetKind["today"]>;

interface NameRow {
  id: string;
  name: string | null;
  orElse?: string;
}

const namesOf = async (db: Kysely<Database>, today: Today, ids: string[]): Promise<Map<string, string>> => {
  const columns = [
    "id",
    `${today.column} as name`,
    ...("orElse" in today ? [`${today.orElse} as orElse`] : []),
  ];
  const rows = await db
    .selectFrom(today.table)
    .select(columns as never)
    .where("id", "in", ids)
    .execute();
  return new Map((rows as NameRow[]).map(({ id, name, orElse }) => [id, String(name ?? orElse)]));
};

// For each kind that keeps a name of today, its names by id.
const todayNames = async (
  db: Kysely<Database>,
  targets: readonly AuditTarget[],
): Promise<Map<string, Map<string, string>>> => {
  const kinds = [...new Set(targets.map(({ kind }) => kind))];
  const found = new Map<string, Map<string, string>>();
  for (const kind of kinds) {
    const today = targetKinds[kind]?.today;
    const ids = targets.filter((target) => target.kind === kind).map(({ id }) => id);
    if (today !== undefined && ids.length > 0) found.set(kind, await namesOf(db, today, [...new Set(ids)]));
  }
  return found;
};

export const shownTargets = async (
  db: Kysely<Database>,
  targets: readonly AuditTarget[],
): Promise<(target: AuditTarget) => ActivityTarget> => {
  const today = await todayNames(db, targets);
  return ({ kind, id, name }) => {
    const names = today.get(kind);
    const nameNow = names === undefined ? name : (names.get(id) ?? null);
    return { kind, id, kindName: targetKinds[kind]?.name ?? kind, nameThen: name, nameNow };
  };
};
