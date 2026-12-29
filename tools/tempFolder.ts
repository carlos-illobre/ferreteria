// A new empty folder deleted when the process ends, for the tests that Node or Playwright run and the end-to-end tests'
// server; those of Vitest have src/backend/app/tempFolder.ts. A process killed by a signal has to turn it into an exit.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";

export const tempFolder = (): string => {
  const folder = mkdtempSync(join(tmpdir(), "ferrebress-tool-"));
  process.once("exit", () => rmSync(folder, { recursive: true, force: true, maxRetries: 3 }));
  return folder;
};
