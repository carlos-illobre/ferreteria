// RF-CF-33, ADR-0048 §20: every cleaner of the stored files goes through deleteFile, which keeps what a database of before names: a new
// one that deletes by itself is found here.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, it } from "vitest";

const backend = fileURLToPath(new URL("..", import.meta.url));

// What they delete is never a stored file: folders of work, secrets, sockets, the databases themselves, the last full copy and a file half written.
const others = [
  "app/deleteFile.ts",
  "app/secretFiles.ts",
  "app/startServer.ts",
  "backup/befores.ts",
  "backup/drillRestore.ts",
  "backup/localBase.ts",
  "backup/packIncremental.ts",
  "backup/pageDelta.ts",
  "backup/prepareBefore.ts",
  "backup/prepareCopy.ts",
  "backup/prepareRestore.ts",
  "backup/restoreFiles.ts",
  "backup/restoreTest.ts",
  "backup/runCopy.ts",
  "backup/wholeCopy.ts",
  "backup/wholeDir.ts",
  "db/databaseOrder.ts",
  "db/dialect.ts",
];

it("RF-CF-33: nobody else deletes files", () => {
  const files = readdirSync(backend, { recursive: true, encoding: "utf8" }).filter(
    (name) => name.endsWith(".ts") && !/(?:\.test|Fixtures|Steps|tempFolder)\.ts$/.test(name),
  );
  const deleting = files.filter((name) =>
    /\b(?:rm|rmSync|unlink|unlinkSync|rmdir)\b[^"]*from "node:fs(?:\/promises)?"/.test(
      readFileSync(join(backend, name), "utf8"),
    ),
  );
  expect(deleting.sort()).toEqual(others);
});
