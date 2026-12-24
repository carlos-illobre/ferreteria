// Checking the activity's chain as Ferrebress does it (RF-AU-13, ADR-0050 §6; S4 SRV-5, SRV-7, SRV-9): the module walks
// it from the cut, yielding between pages, one walk at a time (auditChainTurn), and reports every link that does not
// match. On top, what the app already knew of it (audit_chain_check) must still hold, so deleting the last entries and
// moving the head, or deleting old ones and moving the cut, shows without rehashing anything:
// - the head never goes back, and the entry its last check saw keeps its hash (unless it was legitimately cut);
// - the cut is the one the app's own deletion of expired entries left (none while it deleted nothing).
// Comparing with the ends kept in the copies, where a local change does not reach, is the copies' (backup/auditEnds).
import type { Kysely } from "kysely";
import { verifyChain } from "@modules/audit/server/verifyChain";
import type { AuditBrokenLink, ChainCheck } from "@modules/audit/shared/types";
import type { Database } from "@backend/db/schema";
import { oneAtATime, yieldTurn } from "./auditChainTurn";

type Known = Database["audit_chain_check"];
type Head = Database["audit_head"];

export const knownId = "chain";

export const readKnown = (db: Kysely<Database>): Promise<Known | undefined> =>
  db.selectFrom("audit_chain_check").selectAll().where("id", "=", knownId).executeTakeFirst();

const lostAt = (seq: number): AuditBrokenLink => ({ seq, id: null, at: null });

const entryAt = (db: Kysely<Database>, seq: number) =>
  db.selectFrom("audit_entry").select(["seq", "id", "at", "hash"]).where("seq", "=", seq).executeTakeFirst();

const seenHead = (known: Known): { seq: number; hash: string | null } => ({
  seq: known.head_seq ?? 0,
  hash: known.head_hash,
});

// The head the last check saw: still there (or cut by the app), with the same hash.
const headBreak = async (db: Kysely<Database>, known: Known, head: Head): Promise<AuditBrokenLink | null> => {
  const seen = seenHead(known);
  if (seen.seq <= head.pruned_seq) return null;
  if (head.seq < seen.seq) return lostAt(head.seq + 1);
  const entry = await entryAt(db, seen.seq);
  if (entry === undefined) return lostAt(seen.seq);
  return entry.hash === seen.hash ? null : { seq: entry.seq, id: entry.id, at: entry.at };
};

// The cut: only the app's own deletion moves it (none while it deleted nothing).
const knownCut = (known: Known | undefined): { seq: number; hash: string | null } => ({
  seq: known?.cut_seq ?? 0,
  hash: known?.cut_hash ?? null,
});

const cutBreak = (known: Known | undefined, head: Head): AuditBrokenLink | null => {
  const cut = knownCut(known);
  const isHash = cut.hash === null || head.pruned_hash === cut.hash;
  return head.pruned_seq === cut.seq && isHash ? null : lostAt(head.pruned_seq + 1);
};

export interface ChainFound {
  check: ChainCheck;
  broken: AuditBrokenLink[];
  head: Head;
}

export const checkChain = (db: Kysely<Database>): Promise<ChainFound> =>
  oneAtATime(async () => {
    const known = await readKnown(db);
    const check = await verifyChain(db, { pause: yieldTurn });
    const head = await db.selectFrom("audit_head").selectAll().executeTakeFirstOrThrow();
    const more = [known && (await headBreak(db, known, head)), cutBreak(known, head)];
    const broken = [...check.broken, ...more.filter((link): link is AuditBrokenLink => Boolean(link))];
    return { check, broken: broken.sort((one, other) => one.seq - other.seq), head };
  });

// S4 SRV-5: the end of the chain a copy kept (its .json), against the database: the entry with that seq has that
// hash, or it is the cut the app's deletion left with that hash. An end ahead of the head, or one whose entry was
// written after the copy was taken, is of another time line (a copy restored since): it says nothing.
export interface KeptEnd {
  seq: number;
  hash: string;
  createdAt: string;
}

// An entry of the database against the end a copy kept at its seq.
const entryBreak = async (db: Kysely<Database>, end: KeptEnd): Promise<AuditBrokenLink | null> => {
  const entry = await entryAt(db, end.seq);
  if (entry === undefined || entry.at > end.createdAt) return null;
  return entry.hash === end.hash ? null : { seq: entry.seq, id: entry.id, at: entry.at };
};

export const endBreak = (db: Kysely<Database>, end: KeptEnd): Promise<AuditBrokenLink | null> =>
  oneAtATime(async () => {
    const head = await db.selectFrom("audit_head").selectAll().executeTakeFirstOrThrow();
    if (end.seq > head.seq || end.seq < head.pruned_seq) return null;
    if (end.seq === head.pruned_seq) return end.hash === head.pruned_hash ? null : lostAt(end.seq + 1);
    return entryBreak(db, end);
  });
