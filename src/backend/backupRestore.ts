// The restore command's entry (RF-CF-14, ADR-0048 §12), built to dist/backend/backupRestore.js beside main.js:
// deploy/backup-restore.sh runs it inside the running container (APP_RESTORE_COMMAND), with the server's env,
// database and disk. It never migrates nor writes the live database; the exit status is the command's.
import { dirname, join } from "node:path";
import { securityLimits } from "@shared/security/securityLimits";
import { readConfig } from "@backend/app/readConfig";
import { systemClock } from "@backend/app/systemClock";
import { diskBytes, freeSpacePercent } from "@backend/backup/freeSpace";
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
    freeSpace: freeSpacePercent,
    disk: diskBytes,
    restoreBytes: securityLimits.restoreDatabaseBytes,
    migrations: migrationFiles,
    print: (line) => console.log(line),
  });
} finally {
  await db.destroy();
}
