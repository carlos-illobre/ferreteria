// «Revisar el registro» (ADR-0050 §6, RF-AU-13): walks the chain from the last cut up to the head, a page at a time,
// hashing each entry again from its rows (chainHash), and says how many matched before the first that does not, and
// every one that does not (up to brokenMax): changed, deleted or put in from outside, the last ones missing, or past
// the head. After a link that does not match it goes on from that entry as it is stored, so a later change is found
// too. Between pages it awaits the host's pause, so a long walk lets other work run.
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
  broken: AuditBrokenLink[];
}

export interface VerifyOptions {
  // Awaited between pages (the host yields its turn there).
  pause?: () => Promise<void>;
}

const pageSize = 1000;
// The most links that do not match one walk reports.
export const brokenMax = 100;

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

// The entries of the page that do not follow the link before them; each next one is checked from the entry before
// it as stored.
const brokenOf = async (
  db: Kysely<AuditTables>,
  link: Link,
  page: readonly EntryRow[],
): Promise<EntryRow[]> => {
  const rows = await rowsOf(
    db,
    page.map(({ id }) => id),
  );
  let previous = link;
  return page.filter(({ hash, ...entry }) => {
    const matches =
      entry.seq === previous.seq + 1 &&
      entry.prev_hash === previous.hash &&
      chainHash({ entry, ...rows(entry.id) }) === hash;
    previous = { seq: entry.seq, hash };
    return !matches;
  });
};

// The walk ended at link: the head must be that same entry, or the ones after it are missing.
const missingAfter = (link: Link, head: Head): AuditBrokenLink | null =>
  link.seq === head.seq && link.hash === head.hash ? null : { seq: link.seq + 1, id: null, at: null };

const linkOf = ({ seq, id, at }: EntryRow): AuditBrokenLink => ({ seq, id, at });

// A page walked: until the first link that does not match, the entries count as checked.
const tally = (walked: Walk, page: readonly EntryRow[], broken: readonly EntryRow[]): void => {
  walked.since ??= (page[0] as EntryRow).at;
  const first = broken[0];
  if (walked.broken.length === 0) walked.checked += first === undefined ? page.length : page.indexOf(first);
  walked.broken.push(...broken.map(linkOf));
};

const walk = async (db: Kysely<AuditTables>, head: Head, pause: () => Promise<void>): Promise<Walk> => {
  let link: Link = { seq: head.pruned_seq, hash: head.pruned_hash };
  const walked: Walk = { checked: 0, since: null, broken: [] };
  for (
    let page = await pageAfter(db, link.seq, head);
    page.length > 0;
    page = await pageAfter(db, link.seq, head)
  ) {
    tally(walked, page, await brokenOf(db, link, page));
    link = page.at(-1) as EntryRow;
    await pause();
  }
  const missing = missingAfter(link, head);
  return { ...walked, broken: missing === null ? walked.broken : [...walked.broken, missing] };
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

const noPause = (): Promise<void> => Promise.resolve();

export const verifyChain = async (
  db: Kysely<AuditTables>,
  options: VerifyOptions = {},
): Promise<ChainCheck> => {
  const head = await db.selectFrom("audit_head").selectAll().executeTakeFirstOrThrow();
  const walked = await walk(db, head, options.pause ?? noPause);
  const past = await pastHead(db);
  const broken = (past === undefined ? walked.broken : [...walked.broken, past]).slice(0, brokenMax);
  return {
    ok: broken.length === 0,
    checked: walked.checked,
    since: walked.since,
    brokenAt: broken[0] ?? null,
    broken,
  };
};
