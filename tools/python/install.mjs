// `pnpm python` (ADR-0067 §5): the libraries of the second program that opens the suppliers' sheets (src/backend/lists/otherReader), with their exact
// version and hash, in .python/: for the tests and `pnpm dev:full`. The image installs the same ones (deploy/Dockerfile). Nothing is
// done if they are there already.
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import process from "node:process";

const list = "src/backend/lists/otherReader/requirements.txt";
const folder = ".python";
const stamp = `${folder}/installed.txt`;
const wanted = readFileSync(list, "utf8");

const fail = (why) => {
  console.error(
    `${why}\nSin esto las planillas no se pueden comprobar, y no se importa ninguna (ADR-0067 §5).`,
  );
  process.exit(1);
};
const runs = (words) => {
  try {
    execFileSync("python3", words, { stdio: ["ignore", "ignore", "inherit"] });
    return true;
  } catch {
    return false;
  }
};

if (existsSync(stamp) && readFileSync(stamp, "utf8") === wanted) process.exit(0);
if (!runs(["-c", "import sys; sys.exit(sys.version_info < (3, 10))"]))
  fail("Falta Python 3.10 o más nuevo (`python3`).");
if (!runs(["-m", "pip", "--version"])) fail("Falta pip (en Debian o Ubuntu: `apt install python3-pip`).");
rmSync(folder, { recursive: true, force: true });
const own = ["--target", folder, "--no-deps", "--no-compile", "--only-binary", ":all:", "--require-hashes"];
const quiet = ["--quiet", "--disable-pip-version-check", "--root-user-action", "ignore"];
if (!runs(["-m", "pip", "install", ...quiet, ...own, "-r", list]))
  fail("No se pudieron instalar las librerías de Python.");
writeFileSync(stamp, wanted);
console.log("Listas las librerías de Python, en .python/.");
