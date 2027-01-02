// RF-CF-32, ADR-0048 §17: which files a copy needs, read from its own snapshot and noted for each Google Drive when the copy is made,
// before any is sent: so one that gets there later, or after the product was left without it, stays while that copy is kept.
import type { Kysely } from "kysely";
import { openDatabase } from "@backend/db/dialect";
import type { Database } from "@backend/db/schema";
import { chosenFileKinds } from "@shared/backup/backupFileKinds";
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import { filesNamed, fileSize } from "./copyFiles";

export const neededFiles = async (file: string, settings: BackupSettingValues): Promise<string[]> => {
  const snapshot = openDatabase(file);
  try {
    return await filesNamed(snapshot, chosenFileKinds(settings));
  } finally {
    await snapshot.destroy();
  }
};

// When a copy started, as its name says it: what Drive's list says and what is noted are told apart by nothing else.
export const copyMinute = (at: string): string => `${at.slice(0, 16)}:00.000Z`;

interface Noting {
  slots: readonly number[];
  names: readonly string[];
  // When the copy that needs them started.
  at: string;
  filesDir: string;
}

// Within SQLite's limit of bound values.
const partSize = 400;

const inParts = <Item>(items: readonly Item[]): Item[][] =>
  Array.from({ length: Math.ceil(items.length / partSize) }, (_, at) =>
    items.slice(at * partSize, (at + 1) * partSize),
  );

// The ones known are needed by this copy too: from the first that needed each to the last.
const widen = async (
  db: Kysely<Database>,
  slot: number,
  { names, at }: Pick<Noting, "names" | "at">,
): Promise<void> => {
  for (const part of inParts(names)) {
    const known = db.updateTable("backup_drive_file").where("slot", "=", slot).where("name", "in", part);
    await known.set({ needed_from: at, needed_until: at }).where("needed_from", "=", "").execute();
    await known.set({ needed_from: at }).where("needed_from", ">", at).execute();
    await known.set({ needed_until: at }).where("needed_until", "<", at).execute();
  }
};

// Every one, also those no longer on the server: a Drive may still have them. All or nothing: a copy is noted whole.
export const noteNeeded = async (db: Kysely<Database>, noting: Noting): Promise<void> => {
  const { slots, names, filesDir } = noting;
  const at = copyMinute(noting.at);
  const files: { name: string; size_bytes: number }[] = [];
  for (const name of names) files.push({ name, size_bytes: (await fileSize(filesDir, name)) ?? 0 });
  await db.transaction().execute(async (trx) => {
    for (const slot of slots) {
      await widen(trx, slot, { names, at });
      const needed = { slot, drive_file_id: null, needed_from: at, needed_until: at };
      for (const part of inParts(files))
        await trx
          .insertInto("backup_drive_file")
          .values(part.map((file) => ({ ...file, ...needed })))
          .onConflict((conflict) => conflict.columns(["slot", "name"]).doNothing())
          .execute();
      await trx
        .insertInto("backup_drive_noted")
        .values({ slot, copy_at: at })
        .onConflict((conflict) => conflict.columns(["slot", "copy_at"]).doNothing())
        .execute();
    }
  });
};
