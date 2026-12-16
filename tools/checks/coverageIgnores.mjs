// ADR-0046: no coverage exclusions; code no test exercises is deleted, not hidden with an ignore comment.
import { readFileSync } from "node:fs";
import { filesUnder, report } from "./files.mjs";

const ignore = /(v8|c8|istanbul)\s+ignore/;

report(
  "Exclusión de cobertura",
  filesUnder(["src"], [".ts", ".tsx"]).filter((file) => ignore.test(readFileSync(file, "utf8"))),
);
