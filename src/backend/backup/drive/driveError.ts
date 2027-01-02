// Every way Drive can fail, as a reason of the copies (ADR-0048 §9, §11.10; RF-CF-05, RF-CF-11; plan C7), so the
// caller hands it to reportBackupProblem as it is. It carries only the reason and the HTTP status: never a token, a
// body nor an address (a body may echo what was sent, and an upload's address works as a key).
import type { BackupReason } from "@shared/backup/backupReasons";

export type DriveReason = Extract<
  BackupReason,
  | "unreachable"
  | "accessCut"
  | "notConnected"
  | "driveFull"
  | "driveRefused"
  | "folderMissing"
  | "wrongFolder"
  | "uploadChanged"
  | "accountOut"
>;

export class DriveError extends Error {
  readonly reason: DriveReason;
  // Google's answer, when there was one.
  readonly status: number | null;
  // The Drive it came from, when there are several (RF-CF-31); none, the first.
  slot = 1;

  constructor(reason: DriveReason, status: number | null = null) {
    super(`Google Drive failed: ${reason}${status === null ? "" : ` (HTTP ${status})`}.`);
    this.name = "DriveError";
    this.reason = reason;
    this.status = status;
  }
}

// OAuth answers its error as a string; Drive, as an object with its reasons.
const driveReasonOf = (error: unknown): string | undefined =>
  (error as { errors?: { reason?: string }[] } | undefined)?.errors?.[0]?.reason;

const googleReasonOf = (body: unknown): string | undefined => {
  const error = (body as { error?: unknown } | null)?.error;
  return typeof error === "string" ? error : driveReasonOf(error);
};

const reasonOf = (googleReason: string | undefined): DriveReason => {
  // The owner took the access away, or the refresh token is no longer good: Drive is cut (§3, «Desconectar»).
  if (googleReason === "invalid_grant") return "accessCut";
  if (googleReason === "storageQuotaExceeded") return "driveFull";
  return "driveRefused";
};

// An answer Google gave that is not the one asked for.
export const driveErrorOf = async (response: Response): Promise<DriveError> => {
  const body: unknown = await response.json().catch(() => null);
  return new DriveError(reasonOf(googleReasonOf(body)), response.status);
};
