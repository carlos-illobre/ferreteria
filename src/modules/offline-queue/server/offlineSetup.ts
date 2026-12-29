// What the host brings (ADR-0060 §9): its database, the operations there are and what happens to what waits for a review.
import type { Kysely, Transaction } from "kysely";
import type { OfflineQueueTables } from "./tables";

// The host's database holds the module's tables among its own.
export type OfflineTrx<DB extends OfflineQueueTables> = Transaction<DB>;

// One operation that arrived, ready to be recorded.
export interface Arrived {
  // The one the device made: the id of what it creates.
  id: string;
  kind: string;
  version: number;
  data: unknown;
  userId: string;
  // When it was done, between what the server knows; isExact: the device was sure and it did not have to be moved.
  doneAt: Date;
  isExact: boolean;
  now: Date;
}

// A kind of operation. reasons: every one why a person has to decide it, all of them, read inside the transaction; a person
// may accept them. record writes it, with everything it brings, in the same transaction, and answers what the device is
// told; it throws ForReview for what nobody can accept (ownReasons.repeated: the host already has that id). Any other
// error undoes everything and the device tries again.
export interface OfflineKind<DB extends OfflineQueueTables> {
  versions: number[];
  reasons?: (trx: OfflineTrx<DB>, arrived: Arrived) => Promise<string[]>;
  record: (trx: OfflineTrx<DB>, arrived: Arrived) => Promise<unknown>;
}

// An operation kept for review.
export interface InReview {
  id: string;
  userId: string;
  // As it arrived: null when it is not even an operation.
  operation: { id: string; kind: string; version: number; data: unknown } | null;
  doneAt: Date;
  reasons: string[];
  now: Date;
}

export interface OfflineSetup<DB extends OfflineQueueTables> {
  kinds: Record<string, OfflineKind<DB>>;
  // In the same transaction that keeps it: the host tells whoever reviews. Its answer goes to the device.
  onReview: (trx: OfflineTrx<DB>, review: InReview) => Promise<unknown>;
  // Its account was taken away: what waits of it never goes in.
  isAccountGone: (db: Kysely<DB>, userId: string) => Promise<boolean>;
  newId: (now: Date) => string;
  limits: OfflineLimits;
}

export interface OfflineLimits {
  // After these days a key is closed by itself.
  keyDays: number;
  // Undecided reviews an account may have: past them, «not now».
  openReviews: number;
  // Entries an account may send in an hour: past them, «not now».
  hourlyEntries: number;
}

export const defaultOfflineLimits: OfflineLimits = {
  keyDays: 30,
  openReviews: 200,
  hourlyEntries: 1000,
};
