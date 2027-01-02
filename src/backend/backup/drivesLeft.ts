// RF-CF-33, RF-CF-31, ADR-0048 §20: a Google Drive of somebody the copy does not know cannot go on: it would be of nobody. It is said before
// recovering, and its place is freed once the server answers with the copy: until then the one of before may come back,
// and it still uses it.
import type { Kysely } from "kysely";
import { driveName } from "@shared/backup/driveSlots";
import { deleteSecret, secretsDirOf } from "@backend/app/secretFiles";
import { openDatabase } from "@backend/db/dialect";
import type { Database } from "@backend/db/schema";
import { connectedSlots, driveRowOf, tokenNameOf } from "./drives";

export const drivesLeft = async (live: Kysely<Database>, file: string): Promise<string[]> => {
  const ready = openDatabase(file);
  try {
    const known = await ready.selectFrom("authorized_user").select("id").execute();
    const people = new Set(known.map(({ id }) => id));
    const drives = await live.selectFrom("backup_drive_more").select(["slot", "user_id"]).execute();
    return drives
      .filter(({ user_id }) => !people.has(user_id))
      .map(({ slot }) => `${driveName(slot)} queda desconectado: es de alguien que todavía no estaba.`);
  } finally {
    await ready.destroy();
  }
};

// A token without its row: nobody could see it nor disconnect it, and its place would count as taken. The first is the owner's:
// connecting it again finds its folder.
export const freeDrivesLeft = async (db: Kysely<Database>, filesDir: string): Promise<void> => {
  for (const slot of await connectedSlots(filesDir))
    if (slot !== 1 && !(await driveRowOf(db, slot)))
      await deleteSecret(secretsDirOf(filesDir), tokenNameOf(slot));
};
