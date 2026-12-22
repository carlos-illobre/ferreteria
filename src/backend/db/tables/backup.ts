// Tables of Copias de seguridad (CU-20, ADR-0048 §2, §9, §11.9). Units in the column names (ADR-0023).
import type { BackupCopyKind, BackupOperation, BackupRunStatus } from "@shared/backup/types";

export interface BackupTables {
  // The state of the operations the screen, the retention and the timer need; not an audit (ADR-0048 §11.9). Not in
  // a backup: after a restore the first copy rebuilds it from Drive (§9.4).
  backup_run: {
    id: string;
    operation: BackupOperation;
    // The kind of a copy, named as in its file (§2, capa 4); null for a test, a restore or an alert.
    copy_kind: BackupCopyKind | null;
    status: BackupRunStatus;
    // 1 while it runs, null once it ends: unique, so a second run cannot start (§6).
    busy: 1 | null;
    started_at: string;
    finished_at: string | null;
    // The copy's .db.gz: made, tested or restored.
    file_name: string | null;
    drive_file_id: string | null;
    size_bytes: number | null;
    // The snapshot without compressing, with only the business data: its SHA-256 says «sin cambios» (§6).
    raw_bytes: number | null;
    sha256: string | null;
    raw_sha256: string | null;
    // A BackupReason, with its parameters as JSON (nobody queries them), when it failed or is an alert.
    reason: string | null;
    reason_params: string | null;
    // Sent to Drive's trash by the retention (§7): a copy missing from Drive without it is an alert (§11.6).
    trashed_at: string | null;
    // 0 only for a restore from the terminal until the app, at start, opens its notice (§11.9).
    is_notified: 0 | 1;
  };
  // The connection with Drive: one row. Business data: it comes back with the copy, so a new machine reconnects
  // to the same folder (§3.5, §12). The token is not here, but in data/secrets/drive-token (ADR-0049 §3).
  backup_drive: {
    // UUID v7, written in the folder's mark (§2, capa 3).
    install_id: string;
    // null until the folder is made in Drive.
    folder_id: string | null;
    created_at: string;
  };
}
