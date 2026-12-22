// Drive cut by Google (invalid_grant, accessCut) disconnects it, as «Desconectar» does without a token to give back:
// the token's file goes, so nothing is tried again until someone connects (ADR-0048 §3).
import type { BackupReason } from "@shared/backup/backupReasons";
import { deleteSecret, secretsDirOf } from "@backend/app/secretFiles";

export const forgetCutDrive = async (filesDir: string, reason: BackupReason): Promise<void> => {
  if (reason === "accessCut") await deleteSecret(secretsDirOf(filesDir), "drive-token");
};
