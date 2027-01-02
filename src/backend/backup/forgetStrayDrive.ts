// RF-CF-23 (S7 SRV-3): a Drive token left in an installation closed to copies (its environment said another one for a
// while, with production's env copied whole). Only its file goes: it may be the same grant as production's, and giving
// it back to Google would cut production's copies. At start, preproduction forgets it by itself; an unknown
// environment does not (it may be production, misspelt), and there «Desconectar» does it.
import { driveSlots } from "@shared/backup/driveSlots";
import { deleteSecret, secretsDirOf } from "@backend/app/secretFiles";
import { isWithoutCopies } from "./backupConfig";
import { connectedSlots, tokenNameOf } from "./drives";

export const forgetDriveTokens = async (filesDir: string): Promise<void> => {
  for (const slot of driveSlots) await deleteSecret(secretsDirOf(filesDir), tokenNameOf(slot));
};

export const forgetStrayDrive = async (
  filesDir: string,
  env: Record<string, string | undefined>,
): Promise<void> => {
  if (!isWithoutCopies(env)) return;
  if ((await connectedSlots(filesDir)).length === 0) return;
  await forgetDriveTokens(filesDir);
  console.log("Preproduction keeps no Google Drive connection: the one left here was deleted.");
};
