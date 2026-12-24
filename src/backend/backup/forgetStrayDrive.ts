// RF-CF-23 (S7 SRV-3): a Drive token left in an installation closed to copies (its environment said another one for a
// while, with production's env copied whole). Only its file goes: it may be the same grant as production's, and giving
// it back to Google would cut production's copies. At start, preproduction forgets it by itself; an unknown
// environment does not (it may be production, misspelt), and there «Desconectar» does it.
import { deleteSecret, readSecret, secretsDirOf } from "@backend/app/secretFiles";
import { isWithoutCopies } from "./backupConfig";

export const forgetDriveToken = (filesDir: string): Promise<void> =>
  deleteSecret(secretsDirOf(filesDir), "drive-token");

export const forgetStrayDrive = async (
  filesDir: string,
  env: Record<string, string | undefined>,
): Promise<void> => {
  if (!isWithoutCopies(env)) return;
  if ((await readSecret(secretsDirOf(filesDir), "drive-token", {})) === undefined) return;
  await forgetDriveToken(filesDir);
  console.log("Preproduction keeps no Google Drive connection: the one left here was deleted.");
};
