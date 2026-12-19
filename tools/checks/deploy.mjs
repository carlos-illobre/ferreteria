// ADR-0032 §4–6, ADR-0041 §6, src/CONVENTIONS.md «deploy/»: the deploy and CI scripts pass `shellcheck -x`, and
// the install's templates, checks and file steps, ntfy-listen.sh, notice.sh, install-caddy.sh, switch.sh (with a real
// database, through the host's python3) and signature.sh, each for this app and another one (deploy/test-kit.sh),
// tools/ci/changes.mjs (with real git repositories), tools/ci/url-dependencies.mjs and tools/ci/image-sha.mjs pass
// their tests. A missing
// tool fails in CI; elsewhere the step is skipped with a notice.
import { spawnSync } from "node:child_process";
import { filesUnder, report } from "./files.mjs";

const steps = [
  {
    name: "shellcheck de deploy/ y tools/ci/",
    tools: ["shellcheck"],
    run: ["shellcheck", "-x", ...filesUnder(["deploy", "tools/ci"], [".sh"])],
  },
  {
    name: "pruebas de tools/ci/changes.mjs",
    tools: ["git"],
    run: [process.execPath, "--test", "--test-reporter=dot", "tools/ci/changes.test.mjs"],
  },
  {
    name: "pruebas de tools/ci/image-sha.mjs",
    tools: [],
    run: [process.execPath, "--test", "--test-reporter=dot", "tools/ci/image-sha.test.mjs"],
  },
  {
    name: "pruebas de tools/ci/url-dependencies.mjs",
    tools: [],
    run: [process.execPath, "--test", "--test-reporter=dot", "tools/ci/url-dependencies.test.mjs"],
  },
  { name: "pruebas de la instalación", tools: ["bash"], run: ["bash", "deploy/install_test.sh"] },
  { name: "pruebas de ntfy-listen.sh", tools: ["bash"], run: ["bash", "deploy/ntfy-listen_test.sh"] },
  { name: "pruebas de notice.sh", tools: ["bash"], run: ["bash", "deploy/notice_test.sh"] },
  { name: "pruebas de install-caddy.sh", tools: ["bash"], run: ["bash", "deploy/install-caddy_test.sh"] },
  { name: "pruebas de switch.sh", tools: ["bash", "python3"], run: ["bash", "deploy/switch_test.sh"] },
  { name: "pruebas de signature.sh", tools: ["bash"], run: ["bash", "deploy/signature_test.sh"] },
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
