// ADR-0032 §4–6, src/CONVENTIONS.md «deploy/»: the deploy scripts pass `shellcheck -x`, and ntfy-listen.sh,
// install-caddy.sh and switch.sh pass their tests (switch.sh's with a real database, through the host's python3).
// A missing tool fails in CI; elsewhere the step is skipped with a notice.
import { spawnSync } from "node:child_process";
import { filesUnder, report } from "./files.mjs";

const steps = [
  {
    name: "shellcheck de deploy/",
    tools: ["shellcheck"],
    run: ["shellcheck", "-x", ...filesUnder(["deploy"], [".sh"])],
  },
  { name: "pruebas de ntfy-listen.sh", tools: ["bash"], run: ["bash", "deploy/ntfy-listen_test.sh"] },
  { name: "pruebas de install-caddy.sh", tools: ["bash"], run: ["bash", "deploy/install-caddy_test.sh"] },
  { name: "pruebas de switch.sh", tools: ["bash", "python3"], run: ["bash", "deploy/switch_test.sh"] },
];

const has = (tool) => spawnSync(tool, ["--version"], { stdio: "ignore" }).status === 0;

const failed = ({ name, tools, run: [command, ...args] }) => {
  const missing = tools.filter((tool) => !has(tool));
  if (missing.length > 0) {
    if (process.env.CI) return [`${name}: falta ${missing.join(", ")}`];
    console.warn(`Sin ${missing.join(", ")}: salteo ${name}.`);
    return [];
  }
  return spawnSync(command, args, { stdio: "inherit" }).status === 0 ? [] : [name];
};

report("Despliegue", steps.flatMap(failed));
