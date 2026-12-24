// The anomalies module's data, for the server and the screens alike (ADR-0052 §1, §3, §7, RF-AN-04, RF-AN-06): each
// kind is declared in code with the permission that sees it and the one that reviews it.
import type { GenericSchema, InferOutput } from "valibot";

export type AnomalyKindId = string;

// once: one anomaly per key, forever. count: one open anomaly per key that counts each time; once reviewed or closed,
// the next time opens another.
export type AnomalyRepeat = "once" | "count";

// One kind as the host declares it (declareKind). data: the schema of what it stores; text: how it reads, built from
// that data. A method, so a kind with its own schema still fits a list of any kinds.
export interface AnomalyKindDeclaration<S extends GenericSchema = GenericSchema> {
  id: AnomalyKindId;
  data: S;
  seeWith: string;
  reviewWith: string;
  title: string;
  text(data: InferOutput<S>): string;
  repeat: AnomalyRepeat;
  // pruneReviewed deletes its reviewed ones once old. Only a kind that says so: any other is kept forever.
  isPrunedOnceReviewed?: true;
}

// Every kind of the host, by id (buildKinds).
export type AnomalyKinds = ReadonlyMap<AnomalyKindId, AnomalyKindDeclaration>;

// Who looks, as the host gives it: can tells whether they hold a permission; require throws the host's own refusal
// when they do not (also when it must be confirmed first).
export interface AnomalyViewer {
  userId: string;
  can(permission: string): boolean;
  require(permission: string): void;
}

// One anomaly as the module reads it. data: the stored JSON, parsed; the host reads it with its kind's schema.
// userId null: no one did it (a daily task). occurrences and lastAt: how many times it happened and the last one.
export interface AnomalyRow {
  id: string;
  kind: AnomalyKindId;
  subject: string;
  data: unknown;
  originId: string | null;
  userId: string | null;
  createdAt: string;
  day: string;
  lastAt: string;
  occurrences: number;
  closedAt: string | null;
  reviewedAt: string | null;
  reviewedBy: string | null;
  reviewComment: string | null;
}
