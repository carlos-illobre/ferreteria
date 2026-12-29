// ADR-0032 §4–6, ADR-0041 §6, src/CONVENTIONS.md «deploy/»: the deploy and CI scripts pass `shellcheck -x`, and
// the install's templates, checks and file steps, ntfy-listen.sh, install-caddy.sh, switch.sh (with a real
// database, through the host's python3), signature.sh, backup-restore.sh (ADR-0048 §12) and data-copy.sh (ADR-0049 §1), each for this app and
// another one (deploy/test-kit.sh), tools/ci/changes.mjs (with real git repositories), tools/ci/url-dependencies.mjs and tools/ci/image-sha.mjs pass
// their tests, and so does the Drive probe (tools/drive-probe/, ADR-0048 §13), its Node files at 100 % coverage
// (ADR-0046) and its run.sh for this app and another one; and the mail probe (tools/mail-probe/, ADR-0062 §7), the same way. A missing
// tool fails in CI; elsewhere the step is skipped with a notice.
import { spawnSync } from "node:child_process";
import { filesUnder, report } from "./files.mjs";

const steps = [
  {
    name: "shellcheck de deploy/, tools/ci/ y las sondas",
    tools: ["shellcheck"],
    run: [
      "shellcheck",
      "-x",
      ...filesUnder(["deploy", "tools/ci", "tools/drive-probe", "tools/mail-probe"], [".sh"]),
    ],
  },
  {
    name: "pruebas de tools/ci/changes.mjs",
    tools: ["git"],
    run: [process.execPath, "--test", "--test-reporter=dot", "tools/ci/changes.test.mjs"],
  },
  {
    name: "pruebas de tools/ci/proceso-sdd.mjs",
    tools: ["git"],
    run: [process.execPath, "--test", "--test-reporter=dot", "tools/ci/proceso-sdd.test.mjs"],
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
  {
    name: "pruebas de la sonda de Drive (tools/drive-probe/), con 100 % de cobertura",
    tools: [],
    run: [
      process.execPath,
      "--test",
      "--test-reporter=dot",
      "--experimental-test-coverage",
      "--test-coverage-include=tools/drive-probe/{probe,google,browser,pages,results}.mjs",
      "--test-coverage-lines=100",
      "--test-coverage-branches=100",
      "--test-coverage-functions=100",
      "tools/drive-probe/probe.test.mjs",
      "tools/drive-probe/browser.test.mjs",
    ],
  },
  {
    name: "pruebas de run.sh de la sonda de Drive",
    tools: ["bash"],
    run: ["bash", "tools/drive-probe/run_test.sh"],
  },
  {
    name: "pruebas de la sonda de correo (tools/mail-probe/), con 100 % de cobertura",
    tools: [],
    run: [
      process.execPath,
      "--test",
      "--test-reporter=dot",
      "--experimental-test-coverage",
      "--test-coverage-include=tools/mail-probe/{probe,google,pages}.mjs",
      "--test-coverage-lines=100",
      "--test-coverage-branches=100",
      "--test-coverage-functions=100",
      "tools/mail-probe/probe.test.mjs",
    ],
  },
  {
    name: "pruebas de run.sh de la sonda de correo",
    tools: ["bash"],
    run: ["bash", "tools/mail-probe/run_test.sh"],
  },
  { name: "pruebas de la instalación", tools: ["bash"], run: ["bash", "deploy/install_test.sh"] },
  { name: "pruebas de ntfy-listen.sh", tools: ["bash"], run: ["bash", "deploy/ntfy-listen_test.sh"] },
  { name: "pruebas de install-caddy.sh", tools: ["bash"], run: ["bash", "deploy/install-caddy_test.sh"] },
  { name: "pruebas de switch.sh", tools: ["bash", "python3"], run: ["bash", "deploy/switch_test.sh"] },
  { name: "pruebas de signature.sh", tools: ["bash"], run: ["bash", "deploy/signature_test.sh"] },
  { name: "pruebas de data-copy.sh", tools: ["bash", "python3"], run: ["bash", "deploy/data-copy_test.sh"] },
  {
    name: "pruebas de backup-restore.sh",
    tools: ["bash", "flock"],
    run: ["bash", "deploy/backup-restore_test.sh"],
  },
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
