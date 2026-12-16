// The files the checks read: everything under the given folders with those extensions, skipping builds,
// dependencies, screenshots and proceso-sdd/ (raw notes no tool reads, Constitución 9.2).
import { existsSync, readdirSync } from "node:fs";
import { extname, join } from "node:path";

const skipped = new Set(["node_modules", "dist", ".git", "proceso-sdd", "__screenshots__", "test-results"]);

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (skipped.has(entry.name)) return [];
    const path = join(dir, entry.name);
    return entry.isDirectory() ? walk(path) : [path];
  });

export const filesUnder = (dirs, extensions) =>
  dirs
    .filter((dir) => existsSync(dir))
    .flatMap(walk)
    .filter((file) => extensions.includes(extname(file)));

// Prints each problem and fails the command when there is any.
export const report = (title, problems) => {
  for (const problem of problems) console.error(`${title}: ${problem}`);
  if (problems.length > 0) process.exitCode = 1;
};
