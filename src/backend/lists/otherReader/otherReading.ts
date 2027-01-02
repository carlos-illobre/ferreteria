// RF-LP-22 RNF-30 ADR-0067 §5: a supplier's file opened by the second program (readSheet.py, with openpyxl, xlrd and Python's csv), in a process of
// its own: without environment, files, connections nor programs, with its memory, its time and its answer limited. What keeps it
// from reading the file is told: the list waits, and is never taken as checked.
import { spawn, type ChildProcess } from "node:child_process";
import { existsSync } from "node:fs";
import { delimiter, join } from "node:path";
import { checkZipSize } from "@backend/app/checkZipSize";
import { sheetTurn, type SheetFileKind } from "@backend/app/sheetApart";
import { sheetLimits } from "@backend/app/sheetLimits";
import { securityLimits } from "@shared/security/securityLimits";
import script from "./readSheet.py?raw";

export type OtherFailure =
  // The server has no Python, or not its libraries (`pnpm python`).
  | "noPython"
  | "noLibraries"
  // A file it can not open: a web page, an .ods or an .xlsb with another name, or one badly written.
  | "unsupported"
  | "protected"
  // Past its memory, its time or its answer.
  | "tooMuch";

// text: its answer as it came (OtherBook, in JSON): only the process apart opens it.
export type OtherReading = { kind: "read"; text: string } | { kind: "failed"; why: OtherFailure };

const failures: readonly string[] = ["noLibraries", "unsupported", "protected", "tooMuch"];

// Where `pnpm python` and the image leave them.
const libraries = (): string => join(process.cwd(), ".python");

// The process itself gets no environment, so it is looked for here.
const pythonPath = (): string | undefined =>
  (process.env["PATH"] ?? "")
    .split(delimiter)
    .map((folder) => join(folder, "python3"))
    .find((path) => existsSync(path));

interface Ended {
  status: number | null;
  out: string;
  said: string;
}

// Its input may close before it took the whole file: it says why by itself.
const ignore = (): void => undefined;

const collected = (reader: ChildProcess, most: number): Promise<Ended> =>
  new Promise((resolve, reject) => {
    const [out, said]: [Buffer[], Buffer[]] = [[], []];
    let size = 0;
    const keep = (into: Buffer[]) => (chunk: Buffer) => {
      size += chunk.byteLength;
      if (size > most) reader.kill("SIGKILL");
      else into.push(chunk);
    };
    reader.stdout?.on("data", keep(out));
    reader.stderr?.on("data", keep(said));
    reader.on("error", reject);
    reader.on("close", (status) =>
      resolve({
        status,
        out: Buffer.concat(out).toString("utf8"),
        said: Buffer.concat(said).toString("utf8"),
      }),
    );
  });

const outcomeOf = ({ status, out, said }: Ended): OtherReading => {
  if (status === 0) return { kind: "read", text: out };
  // Killed, by its limits or ours.
  if (status === null) return { kind: "failed", why: "tooMuch" };
  return { kind: "failed", why: (failures.includes(said) ? said : "unsupported") as OtherFailure };
};

export interface OtherLimits {
  megabytes: number;
  timeoutMs: number;
  bytes: number;
}

export const otherLimits: OtherLimits = {
  megabytes: securityLimits.otherReaderMb,
  timeoutMs: sheetLimits.timeoutMs,
  bytes: securityLimits.otherReaderBytes,
};

const run = async (python: string, [bytes, kind]: [Uint8Array, SheetFileKind], limits: OtherLimits) => {
  const { megabytes, timeoutMs, bytes: most } = limits;
  const words = [kind, libraries(), String(megabytes), String(Math.ceil(timeoutMs / 1000))];
  const reader = spawn(python, ["-I", "-S", "-B", "-c", script, ...words], {
    ...{ env: {}, cwd: "/", stdio: "pipe", timeout: timeoutMs, killSignal: "SIGKILL" },
  });
  const ended = collected(reader, most);
  reader.stdin.on("error", ignore);
  reader.stdin.end(bytes);
  return outcomeOf(await ended);
};

const failed = (why: OtherFailure): OtherReading => ({ kind: "failed", why });

export const otherReading = async (
  bytes: Uint8Array,
  kind: SheetFileKind,
  limits = otherLimits,
): Promise<OtherReading> => {
  const python = pythonPath();
  if (!python) return failed("noPython");
  return sheetTurn(async () => {
    if (kind === "xlsx") await checkZipSize(bytes, sheetLimits);
    return run(python, [bytes, kind], limits);
  }).catch(() => failed("unsupported"));
};
