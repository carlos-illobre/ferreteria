// The audit of the production dependencies installed from a URL instead of the npm registry (ADR-0043 §7), such
// as SheetJS from its own site (ADR-0025): `pnpm audit` and Dependabot never look at them. This asks the npm
// registry's advisory database, the one `pnpm audit` asks, for each one by its name and installed version
// (node_modules/<name>/package.json), and fails on any advisory or if it cannot ask. Run by `pnpm audit:prod`,
// after `pnpm install`: node tools/ci/url-dependencies.mjs
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

const advisoriesUrl = "https://registry.npmjs.org/-/npm/v1/security/advisories/bulk";

// The dependencies whose spec is an address, with the version installed.
export const urlDependencies = (manifest, versionOf) =>
  Object.entries(manifest.dependencies ?? {})
    .filter(([, spec]) => /^https?:\/\//.test(spec))
    .map(([name]) => ({ name, version: versionOf(name) }));

// One line per advisory: «name version: title (address)».
export const advisoriesOf = async (dependencies, post = fetch) => {
  if (dependencies.length === 0) return [];
  const query = Object.fromEntries(dependencies.map(({ name, version }) => [name, [version]]));
  const response = await post(advisoriesUrl, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(query),
  });
  if (!response.ok) throw new Error(`the advisory database answered ${response.status}`);
  const found = await response.json();
  return dependencies.flatMap(({ name, version }) =>
    (found[name] ?? []).map((advisory) => `${name} ${version}: ${advisory.title} (${advisory.url})`),
  );
};

const main = async () => {
  const read = (path) => JSON.parse(readFileSync(path, "utf8"));
  const dependencies = urlDependencies(
    read("package.json"),
    (name) => read(`node_modules/${name}/package.json`).version,
  );
  const found = await advisoriesOf(dependencies);
  for (const line of found) console.error(`Dependencia instalada desde una dirección con avisos: ${line}`);
  if (found.length > 0) process.exitCode = 1;
  else
    console.log(
      `Sin avisos para ${dependencies.map(({ name, version }) => `${name} ${version}`).join(", ")}.`,
    );
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) await main();
