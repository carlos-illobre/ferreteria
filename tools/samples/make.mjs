// CU-05, ADR-0025: writes the three invented price lists of docs/analisis/muestras, the samples of the parsers' tests. They
// have the shape of the suppliers' lists and nothing of theirs. After changing one: node tools/samples/make.mjs, and its
// new hash goes in tools/checks/sheetFiles.mjs.
import { writeFileSync } from "node:fs";
import XLSX from "xlsx";
import { erpaList } from "./erpa.mjs";
import { ixnovaList } from "./ixnova.mjs";
import { threeGeList } from "./threeGe.mjs";

const folder = "docs/analisis/muestras";
const lists = {
  "Lista 3GE 26-08-26.xlsx": threeGeList(),
  "Lista ERPA.xlsx": erpaList(),
  "lista_precios_ixnova_14-8-2026.xlsx": ixnovaList(),
};

for (const [name, sheets] of Object.entries(lists)) {
  const book = { SheetNames: Object.keys(sheets), Sheets: sheets };
  writeFileSync(`${folder}/${name}`, XLSX.write(book, { type: "buffer", compression: true, bookSST: true }));
}
