// What a row of backup_run does not know yet when it is written (ADR-0048 §9 and §7): the file, its sizes and
// checksums, and what the retention did with it. Every insert writes every column (no database defaults).
import type { Database } from "@backend/db/schema";

type Unknown =
  | "file_name"
  | "drive_file_id"
  | "size_bytes"
  | "base_name"
  | "raw_bytes"
  | "sha256"
  | "raw_sha256"
  | "trashed_at"
  | "keep_count"
  | "keep_until"
  | "missing_at"
  | "deletion_notice_at"
  | "mark_install_id";

export const emptyRun: { [C in Unknown]: Database["backup_run"][C] & null } = {
  file_name: null,
  drive_file_id: null,
  size_bytes: null,
  base_name: null,
  raw_bytes: null,
  sha256: null,
  raw_sha256: null,
  trashed_at: null,
  keep_count: null,
  keep_until: null,
  missing_at: null,
  deletion_notice_at: null,
  mark_install_id: null,
};
