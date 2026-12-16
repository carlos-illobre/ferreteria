// ADR-0020: every code file starts with its header comment (what it is and, if any, its RF/CU/ADR id).
import { readFileSync } from "node:fs";
import { filesUnder, report } from "./files.mjs";

const dirs = ["src/backend", "src/shared", "tests", "tools", "deploy"];
const code = [".ts", ".tsx", ".js", ".mjs", ".cjs", ".sh"];

const hasHeader = (file) => {
  const lines = readFileSync(file, "utf8").split("\n");
  const first = lines[0]?.startsWith("#!") ? lines[1] : lines[0];
  return /^(\/\/|\/\*|# )/.test(first ?? "");
};

report(
  "Sin comentario de cabecera",
  filesUnder(dirs, code).filter((file) => !hasHeader(file)),
);
