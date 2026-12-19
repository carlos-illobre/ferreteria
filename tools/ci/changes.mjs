// What a range of commits changed, for CI (ADR-0041 §1 and §6): `code` (anything but documentation: it needs the
// whole review and the end-to-end tests) and `image` (a file that enters the image per .dockerignore, or one that
// defines how it is built: it needs a new image and a deploy). Run: node tools/ci/changes.mjs <base> <head>, with
// full commit SHAs; prints `code=<bool>` and `image=<bool>`. Anything it cannot tell (no base, a commit missing
// after a force-push, an unknown .dockerignore pattern, a git error) answers true to both: it fails safe.
import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";

// Files that change the image without entering the build context.
const imageDefiners = new Set([
  "deploy/Dockerfile",
  ".dockerignore",
  ".github/workflows/imagen.yml",
  ".github/workflows/deploy.yml",
]);
const codeDirs = ["src/", "tests/", "tools/", "deploy/", ".github/"];

// Documentation nothing runs: proceso-sdd/ (no tool reads it, Constitución 9.2), and Markdown outside the code
// folders. docs/ is not whole: tests read its samples (docs/analisis/muestras).
export const isDocsOnly = (path) =>
  path.startsWith("proceso-sdd/") || (path.endsWith(".md") && !codeDirs.some((dir) => path.startsWith(dir)));

// A .dockerignore pattern as Docker reads it: `*` and `?` stay within one folder, `**` spans folders.
const patternRegExp = (pattern) => {
  if (/[[\]\\]/.test(pattern)) throw new Error(`patrón de .dockerignore que no sé leer: ${pattern}`);
  let source = "";
  for (let i = 0; i < pattern.length; i++) {
    const char = pattern[i];
    if (char === "*" && pattern[i + 1] === "*") {
      i++;
      if (pattern[i + 1] === "/") {
        i++;
        source += "(?:.*/)?";
      } else source += ".*";
    } else if (char === "*") source += "[^/]*";
    else if (char === "?") source += "[^/]";
    else source += char.replace(/[.+^${}()|]/g, "\\$&");
  }
  return new RegExp(`^${source}$`);
};

const parseDockerignore = (text) =>
  text
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "" && !line.startsWith("#"))
    .map((line) => {
      const exclusion = line.startsWith("!");
      const pattern = (exclusion ? line.slice(1) : line).trim().replace(/^\/+/, "").replace(/\/+$/, "");
      return { exclusion, regExp: patternRegExp(pattern) };
    });

// Whether a file enters the build context: the last pattern that matches it or one of its folders decides.
// Without a .dockerignore (null), everything enters.
export const inImageOf = (dockerignore) => {
  if (dockerignore === null) return () => true;
  const rules = parseDockerignore(dockerignore);
  return (path) => {
    const parts = path.split("/");
    const prefixes = parts.map((_, i) => parts.slice(0, i + 1).join("/"));
    let ignored = false;
    for (const { exclusion, regExp } of rules) {
      if (prefixes.some((prefix) => regExp.test(prefix))) ignored = !exclusion;
    }
    return !ignored;
  };
};

export const classify = (paths, dockerignore) => {
  const inImage = inImageOf(dockerignore);
  return {
    code: paths.some((path) => !isDocsOnly(path)),
    image: paths.some((path) => imageDefiners.has(path) || inImage(path)),
  };
};

const failSafe = { code: true, image: true };
const sha = /^[0-9a-f]{40}$/;

// Both sides of a deletion or a rename count (--no-renames), so a file leaving the image is a change too.
export const changes = (base, head, cwd = process.cwd()) => {
  if (!sha.test(base ?? "") || !sha.test(head ?? "") || /^0+$/.test(base)) return failSafe;
  const git = (...args) =>
    execFileSync("git", args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"] });
  try {
    git("cat-file", "-e", `${base}^{commit}`);
    git("cat-file", "-e", `${head}^{commit}`);
    const paths = git("diff", "--no-renames", "--name-only", "-z", base, head, "--")
      .split("\0")
      .filter(Boolean);
    let dockerignore = null;
    try {
      git("cat-file", "-e", `${head}:.dockerignore`);
      dockerignore = git("show", `${head}:.dockerignore`);
    } catch {
      // No .dockerignore at head: everything enters the image.
    }
    return classify(paths, dockerignore);
  } catch {
    return failSafe;
  }
};

const main = ([base, head]) => {
  const { code, image } = changes(base, head);
  console.log(`code=${code}\nimage=${image}`);
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) main(process.argv.slice(2));
