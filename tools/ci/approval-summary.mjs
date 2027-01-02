// What a version brings to production, in the words of each change (RNF-18): the page the owner reads before approving
// it (.github/workflows/publicar.yml). The titles of the pull requests merged into main between the two commits, newest
// first, and whether the database changes, which is what makes going back lose data (ADR-0041 §4).
// Run: node tools/ci/approval-summary.mjs <commit in production, or ""> <commit to approve>, with full SHAs; prints Markdown.
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

const isCommit = (text) => /^[0-9a-f]{40}$/.test(text ?? "");

// A title is somebody's text: shown as it is, never as Markdown nor HTML.
export const plainText = (title) =>
  title
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim()
    .replace(/[\\`*_{}[\]()<>#+!|~@&]/g, (char) => `&#${char.charCodeAt(0)};`);

// «<number>\t<title>» of each merge: GitHub writes the pull request's number in the subject and its title in the body.
const changeOf = (entry) => {
  const [subject, ...body] = entry.split("\n");
  const number = /^Merge pull request #([0-9]+) /.exec(subject)?.[1];
  return number ? { number, title: body.find((line) => line.trim()) ?? subject } : null;
};

export const summaryOf = ({ from, to, git }) => {
  // The number the pages show (RF-GE-12), as each version was built.
  const number = (commit) => {
    const major =
      /majorVersion = ([0-9]+);/.exec(git("show", `${commit}:src/shared/app-version.ts`))?.[1] ?? "0";
    return `v${major}.${git("rev-list", "--count", "--first-parent", commit).trim()}`;
  };
  const lines = [`## Versión ${number(to)} para producción`, ""];
  if (!isCommit(from))
    return [...lines, "Es la primera versión que se aprueba para producción.", ""].join("\n");
  if (from === to) return [...lines, "**Es la que ya está aprobada:** no cambia nada.", ""].join("\n");
  const isForward = git("merge-base", from, to).trim() === from;
  if (!isForward)
    return [
      ...lines,
      `**Es más vieja que la aprobada (${number(from)}).** Para volver atrás no se usa este botón.`,
      "",
    ].join("\n");
  const changes = git("log", "--first-parent", "--merges", "--format=%s%n%b%x00", `${from}..${to}`)
    .split("\0")
    .map((entry) => changeOf(entry.trim()))
    .filter(Boolean);
  const migrations = git("diff", "--name-only", "--diff-filter=A", from, to)
    .split("\n")
    .filter((path) => /^src\/.*\/migrations\/[^/]+\.ts$/.test(path) && !path.endsWith(".test.ts"));
  return [
    ...lines,
    `Producción tiene aprobada la ${number(from)}. Esto es lo que agrega:`,
    "",
    ...(changes.length > 0
      ? changes.map(({ number: pr, title }) => `- ${plainText(title)} (#${pr})`)
      : ["- Cambios internos, sin nada nuevo a la vista."]),
    "",
    migrations.length > 0
      ? "**Cambia la base de datos.** Si después hay que volver a la versión de antes, se pierde lo que se haya cargado en el medio."
      : "No cambia la base de datos: se puede volver a la versión de antes sin perder nada.",
    "",
  ].join("\n");
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  const [from = "", to] = process.argv.slice(2);
  if (!isCommit(to)) throw new Error("falta el commit completo de la versión que se aprueba");
  const git = (...args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
  process.stdout.write(summaryOf({ from, to, git }));
}
