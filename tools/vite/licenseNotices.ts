// S6 DEP-4: every package the browser build bundles has its license notice in LICENSES.txt (src/frontend/public, served
// with the app): the build fails naming the ones its list (the «- » lines before the first «=====») does not name.
// MIT, BSD and Apache ask to keep their notice with every copy, and the browser gets a copy.
import { readFileSync } from "node:fs";
import type { Plugin } from "vite";

// The packages of those module ids, by their folder in node_modules (the last one in pnpm's paths).
export const bundledPackages = (ids: Iterable<string>): string[] => {
  const packages = new Set<string>();
  for (const id of ids) {
    const name = /.*\/node_modules\/((?:@[^/]+\/)?[^/]+)\//.exec(id)?.[1];
    if (name !== undefined) packages.add(name);
  }
  return [...packages].sort();
};

// The packages that the list of LICENSES.txt does not name, one word of a «- » line each.
export const missingNotices = (packages: string[], notices: string): string[] => {
  const list = notices.split(/^=+$/m)[0] ?? "";
  const named = new Set(
    list
      .split("\n")
      .filter((line) => line.startsWith("- "))
      .flatMap((line) => line.slice(2).split(/\s+/)),
  );
  return packages.filter((name) => !named.has(name)).sort();
};

export const licenseNotices = (file: string): Plugin => ({
  name: "ferrebress-license-notices",
  apply: "build",
  generateBundle() {
    const missing = missingNotices(bundledPackages(this.getModuleIds()), readFileSync(file, "utf8"));
    if (missing.length > 0) {
      this.error(
        `LICENSES.txt no trae el aviso de: ${missing.join(", ")} (S6 DEP-4). Sumalo con el texto de su licencia.`,
      );
    }
  },
});
