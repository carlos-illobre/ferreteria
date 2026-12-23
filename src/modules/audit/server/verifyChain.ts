// «Revisar el registro» (ADR-0050 §6, RF-AU-13): walks the chain from the last cut up to the head, a page at a time,
// hashing each entry again from its rows (chainHash), and says how many matched or the first that does not: one
// changed, deleted or put in from outside, the last ones missing, or one past the head.
import type { Kysely } from "kysely";
import type { AuditBrokenLink, ChainCheck } from "../shared/types";
import { chainHash } from "./chainHash";
import type { AuditTables } from "./tables";

type Head = AuditTables["audit_head"];
type EntryRow = AuditTables["audit_entry"];
interface EntryRows {
  changes: AuditTables["audit_change"][];
  targets: AuditTables["audit_target"][];
}
interface Link {
  seq: number;
  hash: string;
}
interface Walk {
  checked: number;
  since: string | null;
  brokenAt: AuditBrokenLink | null;
}

const pageSize = 1000;

const pageAfter = (db: Kysely<AuditTables>, after: number, head: Head): Promise<EntryRow[]> =>
  db
    .selectFrom("audit_entry")
    .selectAll()
    .where("seq", ">", after)
    .where("seq", "<=", head.seq)
    .orderBy("seq")
    .limit(pageSize)
    .execute();

// The changes by position and the targets by (kind, target_id), as sealEntry hashed them; the targets are sorted
// here, not by the engine, whose text order may differ.
const rowsOf = async (db: Kysely<AuditTables>, ids: readonly string[]) => {
  const changes = await db
    .selectFrom("audit_change")
    .selectAll()
    .where("entry_id", "in", ids)
    .orderBy("position")
    .execute();
  const targets = await db.selectFrom("audit_target").selectAll().where("entry_id", "in", ids).execute();
  const byKey = new Map(targets.map((row) => [`${row.entry_id}\n${row.kind}\n${row.target_id}`, row]));
  const sorted = [...byKey.keys()].sort().map((key) => byKey.get(key) as AuditTables["audit_target"]);
  const byEntry = new Map(ids.map((id): [string, EntryRows] => [id, { changes: [], targets: [] }]));
  for (const row of changes) (byEntry.get(row.entry_id) as EntryRows).changes.push(row);
  for (const row of sorted) (byEntry.get(row.entry_id) as EntryRows).targets.push(row);
  return (id: string): EntryRows => byEntry.get(id) as EntryRows;
};

// The index of the first entry of the page that does not follow the link before it, or -1.
const firstBroken = async (
  db: Kysely<AuditTables>,
  link: Link,
  page: readonly EntryRow[],
): Promise<number> => {
  const rows = await rowsOf(
    db,
    page.map(({ id }) => id),
  );
  let previous = link;
  return page.findIndex(({ hash, ...entry }) => {
    const matches =
      entry.seq === previous.seq + 1 &&
      entry.prev_hash === previous.hash &&
      chainHash({ entry, ...rows(entry.id) }) === hash;
    previous = { seq: entry.seq, hash };
    return !matches;
  });
};

// One page checked from the link before it: the next link, or where it broke and how many matched first.
const checkPage = async (
  db: Kysely<AuditTables>,
  link: Link,
  page: readonly EntryRow[],
): Promise<{ link: Link; broken: { index: number; at: AuditBrokenLink } | null }> => {
  const index = await firstBroken(db, link, page);
  const entry = page[index];
  if (entry === undefined) return { link: page.at(-1) as EntryRow, broken: null };
  return { link, broken: { index, at: { seq: entry.seq, id: entry.id, at: entry.at } } };
};

// The walk ended at link: the head must be that same entry, or the ones after it are missing.
const missingAfter = (link: Link, head: Head): AuditBrokenLink | null =>
  link.seq === head.seq && link.hash === head.hash ? null : { seq: link.seq + 1, id: null, at: null };

const walk = async (db: Kysely<AuditTables>, head: Head): Promise<Walk> => {
  let link: Link = { seq: head.pruned_seq, hash: head.pruned_hash };
  let checked = 0;
  let since: string | null = null;
  for (
    let page = await pageAfter(db, link.seq, head);
    page.length > 0;
    page = await pageAfter(db, link.seq, head)
  ) {
    since ??= (page[0] as EntryRow).at;
    const step = await checkPage(db, link, page);
    if (step.broken !== null)
      return { checked: checked + step.broken.index, since, brokenAt: step.broken.at };
    checked += page.length;
    link = step.link;
  }
  return { checked, since, brokenAt: missingAfter(link, head) };
};

// An entry past the head, in one statement so an action sealed meanwhile is never taken for one.
const pastHead = (db: Kysely<AuditTables>): Promise<AuditBrokenLink | undefined> =>
  db
    .selectFrom("audit_entry")
    .select(["seq", "id", "at"])
    .where("seq", ">", db.selectFrom("audit_head").select("seq"))
    .orderBy("seq")
    .limit(1)
    .executeTakeFirst();

export const verifyChain = async (db: Kysely<AuditTables>): Promise<ChainCheck> => {
  const head = await db.selectFrom("audit_head").selectAll().executeTakeFirstOrThrow();
  const { checked, since, brokenAt } = await walk(db, head);
  const broken = brokenAt ?? (await pastHead(db)) ?? null;
  return { ok: broken === null, checked, since, brokenAt: broken };
};
