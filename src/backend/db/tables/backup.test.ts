// The tables of Copias de seguridad against the database the migrations leave (ADR-0022 §6, ADR-0048 §9).
import { expect, it } from "vitest";
import { columnKinds, type ColumnKinds } from "../columnKinds";
import type { BackupTables } from "./backup";

const expected: ColumnKinds<BackupTables> = {
  backup_run: {
    id: "text",
    operation: "text",
    copy_kind: "text null",
    status: "text",
    busy: "integer null",
    started_at: "text",
    finished_at: "text null",
    file_name: "text null",
    drive_file_id: "text null",
    size_bytes: "integer null",
    raw_bytes: "integer null",
    base_name: "text null",
    sha256: "text null",
    raw_sha256: "text null",
    reason: "text null",
    reason_params: "text null",
    trashed_at: "text null",
    keep_count: "integer null",
    keep_until: "text null",
    missing_at: "text null",
    deletion_notice_at: "text null",
    mark_install_id: "text null",
    is_notified: "integer",
  },
  backup_turn: {
    operation: "text",
    boot_id: "text",
    uptime_s: "integer",
    is_waiting: "integer",
    held: "integer",
  },
  backup_drive: {
    install_id: "text",
    folder_id: "text null",
    created_at: "text",
    connected_at: "text null",
    cut_at: "text null",
    files_folder_id: "text null",
  },
  backup_drive_more: {
    slot: "integer",
    user_id: "text",
    install_id: "text",
    folder_id: "text null",
    created_at: "text",
    connected_at: "text null",
    cut_at: "text null",
    files_folder_id: "text null",
  },
  backup_drive_copy: {
    run_id: "text",
    slot: "integer",
    drive_file_id: "text null",
    reason: "text null",
    trashed_at: "text null",
    missing_at: "text null",
  },
  backup_drive_space: {
    slot: "integer",
    free_bytes: "integer null",
    seen_at: "text",
    files_pending: "integer null",
    files_reason: "text null",
    arrived_at: "text null",
  },
  backup_drive_file: {
    slot: "integer",
    name: "text",
    drive_file_id: "text null",
    size_bytes: "integer",
    needed_from: "text",
    needed_until: "text",
  },
  backup_drive_noted: { slot: "integer", copy_at: "text" },
};

it("ADR-0022 §6: the tables of Copias de seguridad match the database the migrations leave", async () => {
  expect(await columnKinds(Object.keys(expected))).toEqual(expected);
});
