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
    // The full copy an incremental one needs, by its name (RF-CF-34); null: it is a full one.
    base_name: string | null;
    // The snapshot without compressing, with only the business data: its SHA-256 says «sin cambios» (§6).
    raw_bytes: number | null;
    sha256: string | null;
    raw_sha256: string | null;
    // A BackupReason, with its parameters as JSON (nobody queries them), when it failed or is an alert.
    reason: string | null;
    reason_params: string | null;
    // Sent to Drive's trash by the retention (§7): a copy missing from Drive without it is an alert (§11.6).
    trashed_at: string | null;
    // What the retention keeps it for, as the settings said when it was made (§7: lowering a number rules only for
    // the copies made after): the last keep_count of its kind, or an annual copy until keep_until.
    keep_count: number | null;
    keep_until: string | null;
    // Found missing from Drive without the app taking it out (§9.4, §11.6): told once, no longer kept.
    missing_at: string | null;
    // An annual copy whose coming deletion was told (§7), once.
    deletion_notice_at: string | null;
    // The installId of the folder's mark when it is another install's, same app and environment (§2, capa 3).
    mark_install_id: string | null;
    // 0 only for a restore from the terminal until the app, at start, opens its notice (§11.9).
    is_notified: 0 | 1;
  };
  // The timer's last scheduled copy and last test, by the machine's seconds since it started (backup/backupTurns.ts):
  // whether the next one waits for the least time between two, and how many in a row had to.
  backup_turn: {
    operation: Extract<BackupOperation, "copy" | "test">;
    boot_id: string;
    uptime_s: number;
    is_waiting: 0 | 1;
    held: number;
  };
  // The connection with the first Drive, the owner's: one row. Business data: it comes back with the copy, so a new machine reconnects
  // to the same folder (§3.5, §12). The token is not here, but in data/secrets/drive-token (ADR-0049 §3).
  backup_drive: {
    // UUID v7, written in the folder's mark (§2, capa 3).
    install_id: string;
    // null until the folder is made in Drive.
    folder_id: string | null;
    created_at: string;
    // null: connected before they were kept.
    connected_at: string | null;
    // Google cut it (accessCut) and nobody connected it again.
    cut_at: string | null;
    // RF-CF-32: the folder of the files that go with the copies; null until one goes.
    files_folder_id: string | null;
  };
  // RF-CF-31: the other Drives, each of its own account. Business data, as the first one's.
  backup_drive_more: {
    // 2, 3… (@shared/backup/driveSlots); its token is in data/secrets/drive-token-<slot>.
    slot: number;
    // Whose account it is: never shown, and while they may no longer connect one, no copy goes there.
    user_id: string;
    install_id: string;
    folder_id: string | null;
    created_at: string;
    connected_at: string | null;
    cut_at: string | null;
    // RF-CF-32: the folder of the files that go with the copies; null until one goes.
    files_folder_id: string | null;
  };
  // Where each copy is, besides the first Drive (backup_run.drive_file_id), or why it did not get to one, the first
  // included. Not in a backup, as backup_run.
  backup_drive_copy: {
    run_id: string;
    slot: number;
    // null: it is not there, by its reason.
    drive_file_id: string | null;
    // A StopReason or accessCut.
    reason: string | null;
    trashed_at: string | null;
    missing_at: string | null;
  };
  // The free space of each Drive when its last copy went; null: the account has no limit.
  backup_drive_space: {
    slot: number;
    free_bytes: number | null;
    seen_at: string;
    // RF-CF-32: the files left to send there, and the reason (DriveReason) the last one did not go.
    files_pending: number | null;
    files_reason: string | null;
    // The last time it took a copy, or already had the last one: what failed before is over (RF-CF-31).
    arrived_at: string | null;
  };
  // RF-CF-32: the files the copies need in each Drive, by the hash they are named with. Not in a backup.
  backup_drive_file: {
    slot: number;
    name: string;
    // null: a copy needs it and it is not there.
    drive_file_id: string | null;
    size_bytes: number;
    // The first and the last noted copy that needed it (copyMinute); both empty: none of them.
    needed_from: string;
    needed_until: string;
  };
  // RF-CF-32: the copies whose files were noted, by when they started (copyMinute): of any other, nothing is known.
  backup_drive_noted: { slot: number; copy_at: string };
}
