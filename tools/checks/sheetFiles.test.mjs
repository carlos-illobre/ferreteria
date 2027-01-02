// Tests of tools/checks/sheetFiles.mjs with node:test: the invented samples pass, wherever they are; any other sheet, or
// one of them with something changed, does not. Run: node --test tools/checks/sheetFiles.test.mjs (pnpm checks).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { unknownSheets } from "./sheetFiles.mjs";

const folder = "docs/analisis/muestras";
const samples = ["Lista 3GE 26-08-26.xlsx", "Lista ERPA.xlsx", "lista_precios_ixnova_14-8-2026.xlsx"];

test("the three invented samples are known", () => {
  assert.deepEqual(
    unknownSheets(
      samples.map((name) => `${folder}/${name}`),
      readFileSync,
    ),
    [],
  );
});

test("any other sheet is not, even under a sample's name; other files do not count", () => {
  const files = [`${folder}/Lista ERPA.xlsx`, "docs/precios.XLS", "src/lista.csv", "docs/lista.md"];
  assert.deepEqual(
    unknownSheets(files, () => Buffer.from("Código;Precio")),
    files.slice(0, 3),
  );
});
