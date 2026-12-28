// ADR-0025 §1–3: a supplier's file (.xlsx, .xls or .csv, RF-LP-10) read with SheetJS into plain cells (SheetBook):
// each sheet by name, its rows as read, an empty cell as null. Every parser gets them (CU-04), and so does the
// anonymised sample of «Pedir el lector nuevo» (CU-03). A CSV is text: UTF-8 when it is valid UTF-8, else
// Windows-1252 (what spreadsheets save on Windows), so accents arrive as written.
// RNF-30, ADR-0043 §5: within sheetLimits. An .xlsx is unpacked first to measure it (checkZipSize); then SheetJS
// runs in a process of its own, with its own memory cap, no environment (no secrets) and a time limit, one sheet at
// a time, so a hostile file never blocks the server, takes its memory nor brings it down (a worker thread that runs
// out of memory can abort the whole process). The time limit is a timer on purpose: nothing else stops a reading
// that runs too long. Any failure is a 422 (sheet_unreadable).
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { ApiError } from "@modules/request-guard/server/apiError";
import { checkZipSize } from "./checkZipSize";
import { sheetLimits, type SheetLimits } from "./sheetLimits";

export type SheetCell = string | number | null;
export type SheetBook = { name: string; rows: SheetCell[][] }[];

// CommonJS, run by `node -e`: it gets SheetJS by its path, the file (bytes, or a CSV's text) and the limits, and
// answers the book. What a file has is counted here, before it is answered: the server never receives more. A row ends at
// its last written cell: a sheet may say it is far wider, for one cell with a color, and those empty ones are not read.
const readerCode = `
process.once("message", ({ library, input, limits }) => {
  const { read, utils } = require(library);
  const isText = typeof input === "string";
  const book = read(isText ? input : Buffer.from(input), { type: isText ? "string" : "buffer", dense: true, sheetRows: limits.rows + 1 });
  const count = { tabs: 0, rows: 0, cells: 0, letters: 0 };
  const add = (what, many) => {
    count[what] += many;
    if (count[what] > limits[what]) throw new Error("Too many " + what + ".");
  };
  const isEmpty = (cell) => !cell || cell.v === undefined || cell.v === null || cell.t === "e";
  const rowReader = (sheet, from) => (r) => {
    const cells = sheet["!data"][r] || [];
    let end = cells.length;
    while (end > from && isEmpty(cells[end - 1])) end -= 1;
    if (end <= from) return [];
    add("cells", end - from);
    const range = { s: { r, c: from }, e: { r, c: end - 1 } };
    const [row] = utils.sheet_to_json(sheet, { header: 1, raw: true, defval: null, range });
    for (const cell of row) if (typeof cell === "string") add("letters", cell.length);
    return row;
  };
  const sheets = book.SheetNames.map((name) => {
    add("tabs", 1);
    add("letters", name.length);
    const sheet = book.Sheets[name];
    if (!sheet || !sheet["!ref"]) return { name, rows: [] };
    const { s, e } = utils.decode_range(sheet["!ref"]);
    add("rows", e.r - s.r + 1);
    const readRow = rowReader(sheet, s.c);
    return { name, rows: Array.from({ length: e.r - s.r + 1 }, (_, at) => readRow(s.r + at)) };
  });
  process.send(sheets, () => process.disconnect());
});
`;
const library = createRequire(import.meta.url).resolve("xlsx");

const csvText = (bytes: Uint8Array): string => {
  const utf8 = new TextDecoder("utf-8").decode(bytes);
  return utf8.includes("\uFFFD") ? new TextDecoder("windows-1252").decode(bytes) : utf8;
};

const apart = (input: Uint8Array | string, limits: SheetLimits): Promise<SheetBook> =>
  new Promise((resolve, reject) => {
    const reader = spawn(process.execPath, [`--max-old-space-size=${limits.heapMb}`, "-e", readerCode], {
      env: {},
      stdio: ["ignore", "ignore", "ignore", "ipc"],
      serialization: "advanced",
    });
    const timer = setTimeout(() => reader.kill("SIGKILL"), limits.timeoutMs);
    reader.on("error", reject);
    reader.once("message", (book) => resolve(book as SheetBook));
    // After the answer this changes nothing; before it, the reader failed, was stopped or ran out of memory.
    reader.once("exit", () => {
      clearTimeout(timer);
      reject(new Error("The sheet's reader stopped."));
    });
    reader.send({ library, input, limits });
  });

const read = async (
  bytes: Uint8Array,
  kind: "xlsx" | "xls" | "csv",
  limits: SheetLimits,
): Promise<SheetBook> => {
  if (kind === "xlsx") await checkZipSize(bytes, limits);
  return apart(kind === "csv" ? csvText(bytes) : bytes, limits);
};

// One reading at a time: two hostile files never add up their memory.
let queue: Promise<unknown> = Promise.resolve();

export const readBook = (
  bytes: Uint8Array,
  kind: "xlsx" | "xls" | "csv",
  limits = sheetLimits,
): Promise<SheetBook> => {
  const reading = queue.then(() => read(bytes, kind, limits));
  queue = reading.catch(() => undefined);
  return reading.catch(() => {
    throw new ApiError(422, "sheet_unreadable", "The sheet could not be read within the server's limits.");
  });
};
