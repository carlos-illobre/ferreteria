// ADR-0032 §4–5, src/CONVENTIONS.md «deploy/»: the deploy scripts pass `shellcheck -x`, and the webhook's
// verifier and switch.sh pass their tests. A missing tool fails in CI; elsewhere it is skipped with a notice.
import { spawnSync } from "node:child_process";
import { filesUnder, report } from "./files.mjs";

const unittest = "-I -B -m unittest discover -s deploy/webhook -p *_test.py".split(" ");
const steps = [
  ["shellcheck de deploy/", "shellcheck", ["-x", ...filesUnder(["deploy"], [".sh"])]],
  ["pruebas del verificador del webhook", "python3", unittest],
  ["pruebas de switch.sh", "bash", ["deploy/switch_test.sh"]],
];

const failed = ([name, tool, args]) => {
  if (spawnSync(tool, ["--version"], { stdio: "ignore" }).status !== 0) {
    if (process.env.CI) return [`${name}: falta ${tool}`];
    console.warn(`Sin ${tool}: salteo ${name}.`);
    return [];
  }
  return spawnSync(tool, args, { stdio: "inherit" }).status === 0 ? [] : [name];
};

report("Despliegue", steps.flatMap(failed));
