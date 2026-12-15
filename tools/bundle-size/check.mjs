// ADR-0006: the first load (frame + entry screen) must stay under 100 KB of gzipped JS.
// Reads the built index.html and adds up the JS it loads right away (entry and modulepreload).
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const LIMIT = 100 * 1024;
const dist = "dist/frontend";
const html = readFileSync(join(dist, "index.html"), "utf8");
const urls = [...html.matchAll(/(?:src|href)="([^"]+\.js)"/g)].map((match) => match[1]);
const base = process.env.APP_BASE ?? "/";
const files = urls.map((url) => join(dist, url.startsWith(base) ? url.slice(base.length) : url));
const sizes = files.map((file) => ({ file, size: gzipSync(readFileSync(file)).length }));
const total = sizes.reduce((sum, { size }) => sum + size, 0);
const kb = (bytes) => `${(bytes / 1024).toFixed(1)} KB`;

for (const { file, size } of sizes) console.log(`${kb(size)}  ${file}`);
console.log(`Primera carga: ${kb(total)} gzip (límite ${kb(LIMIT)})`);
if (total > LIMIT) {
  console.error("La primera carga pasa el límite del ADR-0006.");
  process.exit(1);
}
