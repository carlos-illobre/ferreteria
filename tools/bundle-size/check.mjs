// ADR-0006: the first load (frame + entry screen) must stay under 100 KB of gzipped JS.
// Reads the built index.html and adds up the JS it loads right away (entry and modulepreload). The mocks of the
// sample phone (app/demo/demoMocks.ts, ADR-0046 §7) come in a file of their own, never in that first load.
// RF-TE-37, ADR-0058 §8: js.keyboard, the files apart with the keyboard modules (app/keyboard/KeyboardLayer.tsx), stay
// under 12 KB gzip and out of the first load.
// RNF-20, ADR-0051 §10 (RF-PN-21): js.bpmnEditor, the file apart with the BPMN editor and viewer that Procesos loads
// with import() when a diagram opens (features/processes/components/DiagramCanvas.tsx), stays under 40 KB gzip
// and out of the first load.
import { readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { gzipSync } from "node:zlib";

const LIMIT = 100 * 1024;
const EDITOR_LIMIT = 40 * 1024;
const KEYBOARD_LIMIT = 12 * 1024;
const DRAWINGS_LIMIT = 2 * 1024;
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
const isDemoMocks = (file) => /^demoMocks-.*\.js$/.test(basename(file));
if (!readdirSync(join(dist, "assets")).some(isDemoMocks) || files.some(isDemoMocks)) {
  console.error(
    "Los datos inventados del celular de muestra tienen que venir aparte, fuera de la primera carga.",
  );
  process.exit(1);
}
if (total > LIMIT) {
  console.error("La primera carga pasa el límite del ADR-0006.");
  process.exit(1);
}

// A part that comes in files of its own, out of the first load, and under its limit.
const checkApart = ({ name, measure, chunks, limit, rule }) => {
  const isChunk = (file) => new RegExp(`^(${chunks.join("|")})-.*\\.js$`).test(basename(file));
  const found = readdirSync(join(dist, "assets")).filter(isChunk);
  if (found.length !== chunks.length || files.some(isChunk)) {
    console.error(`${name} tiene que venir en un archivo aparte, fuera de la primera carga.`);
    process.exit(1);
  }
  const size = found.reduce(
    (sum, file) => sum + gzipSync(readFileSync(join(dist, "assets", file))).length,
    0,
  );
  console.log(`${name} (${measure}): ${kb(size)} gzip (límite ${kb(limit)})`);
  if (size > limit) {
    console.error(`${name} pasa el límite del ${rule}.`);
    process.exit(1);
  }
};

checkApart({
  name: "El editor de diagramas",
  measure: "js.bpmnEditor",
  chunks: ["DiagramCanvas"],
  limit: EDITOR_LIMIT,
  rule: "ADR-0051 §10",
});
checkApart({
  name: "El teclado",
  measure: "js.keyboard",
  // capturing: what the shortcuts share with the screen that changes them.
  chunks: ["KeyboardLayer", "capturing"],
  limit: KEYBOARD_LIMIT,
  rule: "ADR-0058 §8",
});
checkApart({
  name: "Lo que dibuja el teclado",
  measure: "js.keyboardDrawings",
  chunks: ["KeyboardDrawings"],
  limit: DRAWINGS_LIMIT,
  rule: "ADR-0058 §8",
});
