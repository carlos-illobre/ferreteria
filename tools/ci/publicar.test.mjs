// Tests of what .github/workflows/publicar.yml does before and after the owner's approval (RNF-18), with node:test: its own
// steps, taken from the file and run as GitHub runs them (bash -eo pipefail) with stand-ins for Docker, cosign, curl and the
// scripts; and tools/ci/approved-commit.sh. Whatever fails stops before the approval is asked, or does not end green.
// Run: node --test tools/ci/publicar.test.mjs (pnpm checks).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { describe, test } from "node:test";
import { tempFolder } from "../tempFolder.ts";

const workflow = readFileSync(new URL("../../.github/workflows/publicar.yml", import.meta.url), "utf8");
const commit = "a".repeat(40);
const digest = `sha256:${"b".repeat(64)}`;

// The `run` of the step with that name.
const stepOf = (name) => {
  const step = workflow.split(/\n {6}- /).find((part) => part.startsWith(`name: ${name}\n`));
  const lines = step.slice(step.indexOf("run: |\n") + "run: |\n".length).split("\n");
  const end = lines.findIndex((line) => line.trim() && !line.startsWith("          "));
  return lines
    .slice(0, end === -1 ? undefined : end)
    .map((line) => line.slice(10))
    .join("\n");
};

// A folder with those files (bin/ first on the PATH), and a script run there.
const folder = (files) => {
  const dir = tempFolder();
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), `#!/usr/bin/env bash\n${text}\n`, { mode: 0o755 });
  }
  return dir;
};
const run = (dir, args, env = {}) => {
  const { status, stdout, stderr } = spawnSync("bash", args, {
    cwd: dir,
    encoding: "utf8",
    env: {
      PATH: `${dir}/bin:${process.env.PATH}`,
      ...{ RUNNER_TEMP: dir, GITHUB_STEP_SUMMARY: join(dir, "summary"), GITHUB_REPOSITORY: "O/Repo" },
      ...{ GITHUB_API_URL: "https://api.test", GITHUB_RUN_ID: "50", COMMIT: commit, ...env },
    },
  });
  return { status, said: stdout + stderr };
};
const runStep = (dir, name, env) =>
  run(dir, ["--noprofile", "--norc", "-eo", "pipefail", "-c", stepOf(name)], env);

test("every step runs with pipefail: GitHub's own default has none", () =>
  assert.match(workflow, /\ndefaults:\n {2}run:\n {4}shell: bash\n/));

describe("the summary", () => {
  const step = (approved, node) =>
    runStep(folder({ "tools/ci/approved-commit.sh": approved, "bin/node": node }), "Qué agrega");

  test("whole, it says what it brings and how to approve it", () => {
    const { status, said } = step(`echo ${commit}`, 'echo "- Algo nuevo"');
    assert.equal(status, 0);
    assert.match(said, /- Algo nuevo\n\*\*Ya corre en pruebas/);
  });

  test("the approval is not asked if the summary fails, even halfway, or the approved version is not known", () => {
    const halfway = step("echo", 'echo "- Algo"; exit 1');
    assert.notEqual(halfway.status, 0);
    assert.doesNotMatch(halfway.said, /Approve/);
    assert.notEqual(step("exit 1", "echo x").status, 0);
  });
});

describe("approved-commit.sh", () => {
  const script = readFileSync(new URL("approved-commit.sh", import.meta.url), "utf8");
  const approved = ({ inspect, verify = "exit 0", approval = "echo 1000" }) =>
    run(
      folder({
        "tools/ci/approved-commit.sh": script,
        "bin/docker": inspect,
        "deploy/signature.sh": `case $1 in verify) ${verify} ;; approval) ${approval} ;; esac`,
      }),
      ["tools/ci/approved-commit.sh"],
    );
  const image = JSON.stringify({ config: { Labels: { "org.opencontainers.image.revision": commit } } });
  const there = `if [[ $* == *Manifest* ]]; then echo '{"digest":"${digest}"}'; else echo '${image}'; fi`;

  test("the commit, with both signatures", () =>
    assert.deepEqual(approved({ inspect: there }), { status: 0, said: `${commit}\n` }));

  test("nothing approved ever: nothing, without an error", () =>
    assert.deepEqual(approved({ inspect: 'echo "ERROR: ghcr.io/o/repo:estable: not found"; exit 1' }), {
      status: 0,
      said: "",
    }));

  test("a tag somebody moved to a version without the approval, or without deploy.yml's signature: it stops", () => {
    for (const signature of [{ approval: "exit 1" }, { verify: "exit 1" }]) {
      const { status, said } = approved({ inspect: there, ...signature });
      assert.equal(status, 1);
      assert.match(said, /alguien la movió/);
    }
  });

  test("GHCR does not answer: it stops, it is not «nothing approved»", () =>
    assert.equal(approved({ inspect: 'echo "ERROR: Bad Gateway"; exit 1' }).status, 1));
});

describe("the ones left waiting", () => {
  const curl = (list) => `echo "$*" >>calls; [[ $* == *POST* ]] || ${list}`;
  const calls = (dir) => readFileSync(join(dir, "calls"), "utf8");

  test("the older ones are cancelled; neither this one nor a newer one", () => {
    const dir = folder({ "bin/curl": curl(`echo '{"workflow_runs":[{"id":40},{"id":50},{"id":60}]}'`) });
    assert.equal(runStep(dir, "Cancelar las que esperan").status, 0);
    assert.match(calls(dir), /status=waiting/);
    assert.deepEqual(calls(dir).match(/runs\/[0-9]+\/cancel/g), ["runs/40/cancel"]);
  });

  test("none waiting: nothing; GitHub does not answer: it stops", () => {
    const none = folder({ "bin/curl": curl(`echo '{"workflow_runs":[]}'`) });
    assert.equal(runStep(none, "Cancelar las que esperan").status, 0);
    assert.notEqual(runStep(folder({ "bin/curl": "exit 22" }), "Cancelar las que esperan").status, 0);
  });

  test("no turn is held by the whole run: a newer one could not start", () => {
    assert.doesNotMatch(workflow, /^concurrency:/m);
    assert.match(workflow, /\n {4}needs: anteriores\n/);
  });
});

test("approved without production's secrets: not green, and it says that production did not change", () => {
  const dir = folder({ "bin/curl": "echo 200" });
  const { status, said } = runStep(dir, "Avisar a producción y esperar", {
    DEPLOY_URL: "",
    DEPLOY_NTFY_TOPIC: "x",
  });
  assert.equal(status, 1);
  assert.match(said, /producción no cambió/);
});
