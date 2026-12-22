// No tracked text file keeps a git conflict marker: a line that starts with «<<<<<<< » or «>>>>>>> », or is
// exactly «=======». Binary files (with a NUL byte) and proceso-sdd/ (raw notes no tool reads, Constitución 9.2)
// are skipped. Run by `pnpm checks`: node tools/checks/conflictMarkers.mjs
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { report } from "./files.mjs";

const marker = /^(<<<<<<< |>>>>>>> |=======$)/;

// One problem per marker line, «file:line: …»; none for a binary file.
export const conflictMarkers = (file, text) => {
  if (text.includes("\0")) return [];
  return text
    .split(/\r?\n/)
    .flatMap((line, index) =>
      marker.test(line) ? [`${file}:${index + 1}: git conflict marker «${line.trimEnd()}»`] : [],
    );
};

// The tracked files in git's NUL-separated list, proceso-sdd/ aside.
export const trackedFiles = (listed) =>
  listed.split("\0").filter((file) => file !== "" && !file.startsWith("proceso-sdd/"));

const main = () => {
  const listed = execFileSync("git", ["ls-files", "-z"], { encoding: "utf8" });
  // A file deleted but not yet staged is still listed.
  const files = trackedFiles(listed).filter((file) => existsSync(file));
  report(
    "Conflict marker",
    files.flatMap((file) => conflictMarkers(file, readFileSync(file, "latin1"))),
  );
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
