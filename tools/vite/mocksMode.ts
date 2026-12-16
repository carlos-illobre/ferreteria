// Mocks mode (ADR-0046): a frontend import of <folder>/<name> resolves to <folder>/mocks/<name>.ts when that
// file exists, so stores, previews and visual tests run without the backend. Vitest uses it; so may Vite.
import { existsSync } from "node:fs";
import { basename, dirname, extname, join, sep } from "node:path";
import type { Plugin } from "vite";

const frontend = `${sep}src${sep}frontend${sep}`;

const mockOf = (file: string): string | undefined => {
  if (!file.includes(frontend) || file.includes(`${sep}mocks${sep}`)) return undefined;
  const mock = join(dirname(file), "mocks", `${basename(file, extname(file))}.ts`);
  return existsSync(mock) ? mock : undefined;
};

export const mocksMode = (): Plugin => ({
  name: "ferrebress-mocks-mode",
  enforce: "pre",
  async resolveId(source, importer) {
    const resolved = await this.resolve(source, importer, { skipSelf: true });
    return resolved && !resolved.external ? (mockOf(resolved.id) ?? null) : null;
  },
});
