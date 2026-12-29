// Tests only (ADR-0046): a new empty folder of the file's own, deleted when its tests end. The only way to have one in a
// test of src/ (tools/checks/tempFolders.mjs): each left behind fills the machine's disk a little.
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll } from "vitest";

const folders: string[] = [];

// Vitest loads this file again for each file of tests.
afterAll(() => {
  // Something may still be writing as it closes.
  for (const folder of folders) rmSync(folder, { recursive: true, force: true, maxRetries: 3 });
});

export const tempFolder = (): string => {
  const folder = mkdtempSync(join(tmpdir(), "ferrebress-test-"));
  folders.push(folder);
  return folder;
};
