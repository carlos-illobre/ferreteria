// proceso-sdd/ is written only straight to main, by the agent talking with the owner (CLAUDE.md, Constitución 9.2):
// a pull request never changes it. When one does, it is almost always an older tree put over a newer main (a squash
// or a reset after merging main), which deletes entries without anyone noticing. For CI (ADR-0041 §1): it lists the
// files under proceso-sdd/ that the pull request's own commits change, from the merge base of <base> and <head> to
// <head>, by name only (it never reads them). Run: node tools/ci/proceso-sdd.mjs <base> <head>, with full commit SHAs;
// exits 1 naming them, and also when it cannot tell (a missing commit, a git error).
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const sha = /^[0-9a-f]{40}$/;

// The files under proceso-sdd/ that head changes since its merge base with base; null if it cannot tell.
export const touched = (base, head, cwd = process.cwd()) => {
  if (!sha.test(base ?? "") || !sha.test(head ?? "")) return null;
  const git = (...args) =>
    execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  try {
    const from = git("merge-base", base, head).trim();
    return git("diff", "--no-renames", "--name-only", "-z", from, head, "--", "proceso-sdd/")
      .split("\0")
      .filter(Boolean);
  } catch {
    return null;
  }
};

export const message = (paths) =>
  paths === null
    ? "No pude comparar proceso-sdd/ con la base del PR (falta un commit o falló git): revisalo a mano."
    : `Este PR cambia proceso-sdd/ (${paths.join(", ")}), que solo se escribe directo en main. Casi siempre es un ` +
      "árbol viejo puesto sobre un main más nuevo, que borra entradas sin que se note. Para deshacerlo: " +
      "git fetch origin main && git checkout origin/main -- proceso-sdd/ && git commit -m 'Restore proceso-sdd from main' && git push.";

const main = ([base, head]) => {
  const paths = touched(base, head);
  if (paths !== null && paths.length === 0) return;
  console.log(`::error title=proceso-sdd/ cambiado::${message(paths)}`);
  process.exitCode = 1;
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main(process.argv.slice(2));
