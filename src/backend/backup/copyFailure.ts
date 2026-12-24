// A copy that stopped on the server's side, before anything went to Drive (ADR-0048 §9.1 and §9.2): no room to build
// it, or a snapshot that did not pass the checks. Drive's own failures are DriveError.
import type { BackupReason } from "@shared/backup/backupReasons";
import type { RoomLack } from "./roomLack";

export class CopyFailure extends Error {
  readonly reason: Extract<BackupReason, "noSpace" | "badDatabase">;
  readonly room: RoomLack | null;

  constructor(reason: CopyFailure["reason"], room: RoomLack | null = null) {
    super(`The copy stopped: ${reason}.`);
    this.name = "CopyFailure";
    this.reason = reason;
    this.room = room;
  }
}
