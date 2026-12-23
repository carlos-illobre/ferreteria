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

// CommonJS, run by `node -e`: it gets SheetJS by its path and the file (bytes, or a CSV's text), and answers the book.
const readerCode = `
process.once("message", ({ library, input, rows }) => {
  const { read, utils } = require(library);
  const isText = typeof input === "string";
  const book = read(isText ? input : Buffer.from(input), { type: isText ? "string" : "buffer", sheetRows: rows + 1 });
  const sheets = book.SheetNames.map((name) => ({
    name,
    rows: utils.sheet_to_json(book.Sheets[name], { header: 1, raw: true, defval: null }),
  }));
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
    reader.send({ library, input, rows: limits.rows });
  });

const read = async (
  bytes: Uint8Array,
  kind: "xlsx" | "xls" | "csv",
  limits: SheetLimits,
): Promise<SheetBook> => {
  if (kind === "xlsx") await checkZipSize(bytes, limits);
  const book = await apart(kind === "csv" ? csvText(bytes) : bytes, limits);
  if (book.some(({ rows }) => rows.length > limits.rows)) throw new Error("Too many rows.");
  return book;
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
