// docs/ux/lineamientos.md «Fechas», RF-GE-16: every box of a date opens the calendar: it is the kit's DateField or DateInput, never a box
// of its own that asks for «dd/mm/aaaa», nor the browser's.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { filesUnder, report } from "./files.mjs";

const kit = "src/modules/ui-kit/client/ui/Calendar/";
const asked = /["'`>](dd?[/.-]mm?[/.-])?mm?[/.-]a{2,4}["'`<]|["'`>]dd?[/.-]mm?([/.-]a{2,4})?["'`<]/i;
const browsers = /\btype[=:]\s*\{?["'`](date|month|week|datetime-local)["'`]/;

export const makesDateBox = (file, text) =>
  !file.startsWith(kit) && !/\.test\.tsx?$/.test(file) && (asked.test(text) || browsers.test(text));

if (import.meta.url === pathToFileURL(process.argv[1]).href)
  report(
    "Caja de fecha sin su calendario: usá DateField o DateInput de ui-kit",
    filesUnder(["src"], [".ts", ".tsx"]).filter((file) => makesDateBox(file, readFileSync(file, "utf8"))),
  );
