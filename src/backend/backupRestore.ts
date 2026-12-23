// The restore command's entry (RF-CF-14, ADR-0048 §12), built to dist/backend/backupRestore.js beside main.js:
// deploy/backup-restore.sh runs it inside the running container (APP_RESTORE_COMMAND), with the server's env and
// database. It never migrates nor writes the live database; the exit status is the command's.
import { dirname, join } from "node:path";
import { readConfig } from "@backend/app/readConfig";
import { systemClock } from "@backend/app/systemClock";
import { restoreCommand } from "@backend/backup/restoreCommand";
import { openDatabase } from "@backend/db/dialect";
import { migrationFiles } from "@backend/db/migrationFiles";

const { dbFile } = readConfig(process.env);
const db = openDatabase(dbFile);
try {
  process.exitCode = await restoreCommand(process.argv.slice(2), {
    db,
    clock: systemClock,
    filesDir: join(dirname(dbFile), "files"),
    env: process.env,
    google: { fetch },
    migrations: migrationFiles,
    print: (line) => console.log(line),
  });
} finally {
  await db.destroy();
}
