// ADR-0036 RF-US-12: builds src/frontend/sw.ts into sw.js at the root of the build and writes into it the
// list of the build's files (what it keeps in its cache) and a cache name that changes with any of them.
import { createHash } from "node:crypto";
import type { Plugin } from "vite";

const SW_FILE = "sw.js";

export const serviceWorker = (entry: string): Plugin => ({
  name: "ferrebress-service-worker",
  apply: "build",
  enforce: "post",
  buildStart() {
    this.emitFile({ type: "chunk", id: entry, fileName: SW_FILE });
  },
  generateBundle(_, bundle) {
    const sw = bundle[SW_FILE];
    if (sw?.type !== "chunk") return;
    const others = Object.values(bundle).filter((file) => file !== sw);
    const hash = createHash("sha256");
    for (const file of others) hash.update(file.type === "chunk" ? file.code : file.source);
    const build = {
      cache: `build-${hash.digest("hex").slice(0, 12)}`,
      files: others.map((file) => file.fileName),
    };
    sw.code = sw.code.replace("__BUILD__", JSON.stringify(build));
  },
});
