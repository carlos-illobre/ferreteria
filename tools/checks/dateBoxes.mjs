// docs/ux/lineamientos.md «Fechas», RF-GE-16: every box of a date opens the calendar: it is the kit's DateField or DateInput, never a box
// of its own that asks for «dd/mm/aaaa», nor the browser's, nor a list of months; and there is no other calendar.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { filesUnder, report } from "./files.mjs";

const kit = "src/modules/ui-kit/client/ui/Calendar/";
const asked = /["'`>](dd?[/.-]mm?[/.-])?mm?[/.-]a{2,4}["'`<]|["'`>]dd?[/.-]mm?([/.-]a{2,4})?["'`<]/i;
const browsers = /\btype[=:]\s*\{?["'`](date|month|week|datetime-local)["'`]/;
// The months to choose one, in a list that opens.
const months = /<Select\b(=>|[^>])*?\bmonth(Words|Name|Text)\(/i;
// The head of a week, or the kit's calendar by its parts.
const calendars = [
  /(["'`])(L|Lu|Lun)\1,\s*(["'`])(M|Ma|Mar)\3/i,
  /\bimport (?!type\b)[^;]*ui\/Calendar\//,
  /\bdata-day=/,
];
// A day of the week in words, and an invented graph.
const others = [
  "src/modules/es-ar/shared/weekdayName.ts",
  "src/frontend/features/reports/mocks/periodReports.ts",
];

const isRead = (file) => !file.startsWith(kit) && !/\.test\.tsx?$/.test(file) && !others.includes(file);

export const makesDateBox = (file, text) =>
  isRead(file) &&
  [asked, browsers, months, ...(file.endsWith("client/ui/index.ts") ? [] : calendars)].some((look) =>
    look.test(text),
  );

if (import.meta.url === pathToFileURL(process.argv[1]).href)
  report(
    "Caja de fecha o calendario propio: usá DateField, DateInput o CalendarPopover de ui-kit",
    filesUnder(["src"], [".ts", ".tsx"]).filter((file) => makesDateBox(file, readFileSync(file, "utf8"))),
  );
