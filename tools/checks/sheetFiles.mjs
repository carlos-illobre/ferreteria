// Constitución 11.1, ADR-0025: the repository is public, so no supplier's price list is in it: the only sheets are the
// invented samples tools/samples/make.mjs writes, known by their hash. Run by `pnpm checks`:
// node tools/checks/sheetFiles.mjs
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { trackedFiles } from "./conflictMarkers.mjs";
import { report } from "./files.mjs";

// The SHA-256 of each invented sample: the new one goes here when make.mjs writes it again.
const invented = new Set([
  "61824836fcb9fc7e3432832586e5869373066043a82565eac70d21a2473e5e33", // Lista 3GE 26-08-26.xlsx
  "b5eeda020bda4b2066bf4e4a780784ec794ee4e243e57d6a22a49b04cd1ab2b0", // Lista ERPA.xlsx
  "b2e78f56068ed1ef642b94910c907fd0d8aa8c2421715a0e2dfc54bf01ea3892", // lista_precios_ixnova_14-8-2026.xlsx
]);
const sheet = /\.(xls[xmb]?|xlt[xm]?|ods|csv|tsv)$/i;

// The sheets that are no invented sample; read gives the bytes of a file.
export const unknownSheets = (files, read) =>
  files.filter(
    (file) => sheet.test(file) && !invented.has(createHash("sha256").update(read(file)).digest("hex")),
  );

const main = () => {
  // The ones not added yet too: it is said before the commit.
  const listed = execFileSync("git", ["ls-files", "-z", "-co", "--exclude-standard"], { encoding: "utf8" });
  const files = trackedFiles(listed).filter((file) => existsSync(file));
  report(
    "Sheet that is no invented sample (never a supplier's: ADR-0025)",
    unknownSheets(files, readFileSync),
  );
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main();
