// ADR-0036 RF-US-12: builds src/frontend/sw.ts into sw.js at the root of the build and writes into it the list of the
// build's files (what it keeps in its cache), each with its SHA-256 and its type (§6, S11 NEW-21: nothing kept is served
// unchecked), a cache name that changes with any of them, and the headers of the page when it comes from there: the site's own, written here and not taken
// from the kept answer, which whoever sits at the browser can rewrite.
import { createHash } from "node:crypto";
import { extname } from "node:path";
import type { Plugin } from "vite";
import { siteHeaders } from "../../src/shared/security/siteHeaders.ts";

const SW_FILE = "sw.js";

const types: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".svg": "image/svg+xml",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".wasm": "application/wasm",
};

const hashOf = (content: string | Uint8Array, as: "base64" | "hex"): string =>
  createHash("sha256").update(content).digest(as);

// A file of a new kind stops the build until its type is here: the worker would serve it without one.
const typeOf = (file: string): string => {
  const type = types[extname(file)];
  if (!type) throw new Error(`tools/vite/serviceWorker.ts does not know the type of ${file}`);
  return type;
};

// What only a few people open, with network and heavy, is not kept on every device: it is asked for when it is needed. pdf.js, which draws a
// salary receipt (ADR-0061 §5), and the invented one of the mocks. And the page an employee opens their receipt with, which is not the app (ADR-0063).
const isApart = (file: string): boolean => /\/pdf(\.\w+)*-[\w-]+\.js$|\.pdf$|(^|\/)recibo[.-]/.test(file);

export interface BuiltFile {
  name: string;
  content: string | Uint8Array;
}

// What sw.ts reads as __BUILD__.
export const buildList = (
  built: BuiltFile[],
): { cache: string; files: Record<string, [string, string]>; pageHeaders: Record<string, string> } => {
  const files = Object.fromEntries(
    built
      .filter(({ name }) => !isApart(name))
      .map(({ name, content }): [string, [string, string]] => [
        name,
        [`sha256-${hashOf(content, "base64")}`, typeOf(name)],
      ]),
  );
  const list = { files, pageHeaders: siteHeaders };
  return { cache: `checked-${hashOf(JSON.stringify(list), "hex").slice(0, 12)}`, ...list };
};

export const serviceWorker = (entry: string): Plugin => ({
  name: "ferrebress-service-worker",
  apply: "build",
  buildStart() {
    this.emitFile({ type: "chunk", id: entry, fileName: SW_FILE });
  },
  // After every other plugin's: the hashes are of the files as they are written.
  generateBundle: {
    order: "post",
    handler(_, bundle) {
      const sw = bundle[SW_FILE];
      if (sw?.type !== "chunk") return;
      const built = Object.values(bundle)
        .filter((file) => file !== sw)
        .map((file) => ({ name: file.fileName, content: file.type === "chunk" ? file.code : file.source }));
      sw.code = sw.code.replace("__BUILD__", () => JSON.stringify(buildList(built)));
    },
  },
});
