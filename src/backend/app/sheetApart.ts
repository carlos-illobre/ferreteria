// RNF-30, ADR-0043 §5: a supplier's file read with SheetJS within sheetLimits. An .xlsx is unpacked first to measure
// it (checkZipSize); then SheetJS runs in a process of its own, with its own memory cap, no environment (no secrets)
// and a time limit, one file at a time, so a hostile file never blocks the server, takes its memory nor brings it
// down (a worker thread that runs out of memory can abort the whole process). The time limit is a timer on purpose:
// nothing else stops a reading that runs too long. All the work a file asks for is done there: what comes back is taken as
// it is. Any failure is a 422 (sheet_unreadable).
import { spawn } from "node:child_process";
import { createRequire } from "node:module";
import { ApiError } from "@modules/request-guard/server/apiError";
import { checkZipSize } from "./checkZipSize";
import type { SheetLimits } from "./sheetLimits";
import textFileCode from "./textFile.cjs?raw";

export type SheetFileKind = "xlsx" | "xls" | "csv";

export interface SheetReading {
  // A script (bookReader.cjs, viewReader.cjs), run by `node -e`, with its `globalThis.readSheet = (library, file, limits, add) =>
  // answer`. It gets SheetJS, the file (bytes, or a CSV's text and its separator), the limits and `add(what, many)`, which counts rows,
  // cells… over the whole file and stops past their limit, so the server never receives more. What it throws is an
  // unreadable sheet.
  code: string;
  bytes: Uint8Array;
  kind: SheetFileKind;
  limits: SheetLimits;
  // What `readSheet` gets besides: plain data.
  more?: unknown;
}

const runCode = `
process.once("message", ({ library, input, limits, more }) => {
  const isText = typeof input === "string";
  const file = isText ? textFile(input) : { data: Buffer.from(input), type: "buffer" };
  const newAdd = () => {
    const count = { tabs: 0, rows: 0, cells: 0, letters: 0 };
    return (what, many) => {
      count[what] += many;
      if (count[what] > limits[what]) throw new Error("Too many " + what + ".");
    };
  };
  const answer = readSheet(require(library), file, limits, newAdd(), { more, newAdd });
  process.send(answer, () => process.disconnect());
});
`;
const library = createRequire(import.meta.url).resolve("xlsx");

// A CSV is text: UTF-8 when it is valid UTF-8, else Windows-1252 (what spreadsheets save on Windows), so accents
// arrive as written.
const csvText = (bytes: Uint8Array): string => {
  const utf8 = new TextDecoder("utf-8").decode(bytes);
  return utf8.includes("\uFFFD") ? new TextDecoder("windows-1252").decode(bytes) : utf8;
};

const apart = <Answer>({ code, bytes, kind, limits, more }: SheetReading): Promise<Answer> =>
  new Promise((resolve, reject) => {
    const reader = spawn(
      process.execPath,
      [`--max-old-space-size=${limits.heapMb}`, "-e", textFileCode + code + runCode],
      {
        env: {},
        stdio: ["ignore", "ignore", "ignore", "ipc"],
        serialization: "advanced",
      },
    );
    const timer = setTimeout(() => reader.kill("SIGKILL"), limits.timeoutMs);
    reader.on("error", reject);
    reader.once("message", (answer) => resolve(answer as Answer));
    // After the answer this changes nothing; before it, the reader failed, was stopped or ran out of memory.
    reader.once("exit", () => {
      clearTimeout(timer);
      reject(new Error("The sheet's reader stopped."));
    });
    reader.send({ library, input: kind === "csv" ? csvText(bytes) : bytes, limits, more });
  });

const read = async <Answer>(reading: SheetReading): Promise<Answer> => {
  if (reading.kind === "xlsx") await checkZipSize(reading.bytes, reading.limits);
  return apart<Answer>(reading);
};

// One reading at a time, also by the second program (lists/otherReader): two hostile files never add up their memory.
let queue: Promise<unknown> = Promise.resolve();

export const sheetTurn = <Answer>(work: () => Promise<Answer>): Promise<Answer> => {
  const answer = queue.then(work);
  queue = answer.catch(() => undefined);
  return answer;
};

export const sheetApart = <Answer>(reading: SheetReading): Promise<Answer> =>
  sheetTurn(() => read<Answer>(reading)).catch(() => {
    throw new ApiError(422, "sheet_unreadable", "The sheet could not be read within the server's limits.");
  });
