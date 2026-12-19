// ADR-0022 §3 and §7: migrations, the app's and each reusable module's (ADR-0047 §7), are named
// <yyyymmddhhmm>_<feature>_<what>.ts and use only the allowed column types (text, integer); no raw SQL, REAL,
// autoincrement or rowid (non-portable code is in dialect.ts).
import { readFileSync } from "node:fs";
import { basename } from "node:path";
import { filesUnder, report } from "./files.mjs";

const name = /^\d{12}_[a-z][a-z0-9-]*_[a-zA-Z0-9]+\.ts$/;
const column = /addColumn\(\s*["'`][^"'`]*["'`]\s*,\s*([^,)]+)/g;
const allowed = new Set(['"text"', '"integer"']);
const forbidden = [/\bsql\s*[`.]/, /autoIncrement/i, /\browid\b/i, /["']real["']/i];

const problems = (file) => {
  const text = readFileSync(file, "utf8");
  const types = [...text.matchAll(column)].map((match) => match[1].trim().replaceAll("'", '"'));
  return [
    ...(name.test(basename(file))
      ? []
      : ["nombre fuera de la regla <aaaammddhhmm>_<funcionalidad>_<qué>.ts"]),
    ...types.filter((type) => !allowed.has(type)).map((type) => `tipo de columna no permitido: ${type}`),
    ...forbidden.filter((word) => word.test(text)).map((word) => `prohibido: ${word.source}`),
  ].map((problem) => `${file}: ${problem}`);
};

const migrations = filesUnder(["src/backend/db/migrations", "src/modules"], [".ts"]).filter(
  (file) => /[/\\]migrations[/\\]/.test(file) && !file.endsWith(".test.ts"),
);
report("Migración", migrations.flatMap(problems));
