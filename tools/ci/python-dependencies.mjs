// The audit of the Python libraries of the second program that opens the suppliers' sheets (ADR-0067 §5, ADR-0043 §7): `pnpm audit` does not see
// them. It asks the Python package index for the advisories of each exact version in requirements.txt, and fails on any or if it
// cannot ask. Run by `pnpm audit:prod`: node tools/ci/python-dependencies.mjs
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const list = "src/backend/lists/otherReader/requirements.txt";

// Every line names one version and its hash: anything else would install what nobody looked at.
export const pythonDependencies = (text) =>
  text
    .split("\n")
    .filter((line) => line.trim() && !line.startsWith("#"))
    .map((line) => {
      const [, name, version] = /^([\w.-]+)==([\w.]+) --hash=sha256:[0-9a-f]{64}$/.exec(line.trim()) ?? [];
      if (!name) throw new Error(`Sin versión exacta o sin hash: ${line}`);
      return { name, version };
    });

// One line per advisory: «name version: id (address)».
export const advisoriesOf = async (dependencies, get = fetch) => {
  const found = [];
  for (const { name, version } of dependencies) {
    const response = await get(`https://pypi.org/pypi/${name}/${version}/json`);
    if (!response.ok) throw new Error(`the package index answered ${response.status} for ${name}`);
    const { vulnerabilities = [] } = await response.json();
    for (const { id, link, withdrawn } of vulnerabilities)
      if (!withdrawn) found.push(`${name} ${version}: ${id} (${link})`);
  }
  return found;
};

const main = async () => {
  const dependencies = pythonDependencies(readFileSync(list, "utf8"));
  const found = await advisoriesOf(dependencies);
  for (const line of found) console.error(`Librería de Python con avisos: ${line}`);
  if (found.length > 0) process.exitCode = 1;
  else
    console.log(
      `Sin avisos para ${dependencies.map(({ name, version }) => `${name} ${version}`).join(", ")}.`,
    );
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
