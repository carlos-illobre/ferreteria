// No test leaves a folder in the machine's temporary one: only the helpers that delete them make one (a million left
// behind filled a disk), and the server's code that deletes its own at once.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { filesUnder, report } from "./files.mjs";

const allowed = [
  "src/backend/app/tempFolder.ts",
  "tools/tempFolder.ts",
  // databaseBytes: deleted in the same function.
  "src/backend/db/dialect.ts",
];

export const makesOne = (file, text) => !allowed.includes(file) && /\bmkdtemp(Sync)?\b/.test(text);

if (import.meta.url === pathToFileURL(process.argv[1]).href)
  report(
    "Carpeta temporal sin tempFolder(), que la borra",
    filesUnder(["src", "tests", "tools"], [".ts", ".tsx", ".js", ".mjs"])
      .filter((file) => !file.startsWith("tools/checks/tempFolders"))
      .filter((file) => makesOne(file, readFileSync(file, "utf8"))),
  );
