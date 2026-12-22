// The chain's link (ADR-0050 §6, RF-AU-13): hash = sha256(prev_hash + the entry without its hash, its changes in
// position order and its targets in (kind, target_id) order), each row as JSON with its keys sorted, one per line.
// Whoever checks the chain reads the rows back in those orders and calls this again.
import { createHash } from "node:crypto";
import type { AuditTables } from "./tables";

export interface ChainRows {
  entry: Omit<AuditTables["audit_entry"], "hash">;
  changes: readonly AuditTables["audit_change"][];
  targets: readonly AuditTables["audit_target"][];
}

const canonical = (row: object): string => JSON.stringify(row, Object.keys(row).sort());

export const chainHash = ({ entry, changes, targets }: ChainRows): string =>
  createHash("sha256")
    .update(entry.prev_hash)
    .update([entry, ...changes, ...targets].map(canonical).join("\n"))
    .digest("hex");
