// RNF-30 ADR-0067 §5: the second program, apart: without environment, files, connections nor programs, and within its limits. Without it, or if it
// fails, it says so and nothing counts as checked.
import { afterEach, describe, expect, it, vi } from "vitest";
import * as xlsx from "xlsx";
import { zipBomb } from "@backend/app/zipBomb";
import { keptReading } from "./keptReading";
import { otherLimits, otherReading, type OtherReading } from "./otherReading";

const held = vi.hoisted(() => ({ script: null as string | null }));
vi.mock("./readSheet.py?raw", async (original) => {
  const { default: real } = await original<{ default: string }>();
  return {
    get default() {
      return held.script ?? real;
    },
  };
});

afterEach(() => {
  held.script = null;
  vi.unstubAllEnvs();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const list = Buffer.from("A1;Martillo;100\n");
const failed = (why: string): object => ({ kind: "failed", why });
// The guards of the script, with something else to read.
const guarded = async (act: string): Promise<OtherReading> => {
  const real = (await vi.importActual<{ default: string }>("./readSheet.py?raw")).default;
  held.script = real.replace(
    "    formats = Formats()\n    sign",
    `    ${act}\n    formats = Formats()\n    sign`,
  );
  expect(held.script).not.toBe(real);
  return otherReading(list, "csv");
};

describe("the second program (RNF-30)", { timeout: 30_000 }, () => {
  it("RNF-30: it gets no environment, and may open no file, connection nor program", async () => {
    vi.stubEnv("SECRETO", "made-up");
    expect((await guarded("import os; assert 'SECRETO' not in os.environ")).kind).toBe("read");
    for (const act of [
      "open('/etc/hostname').read()",
      "open('/tmp/x', 'w')",
      "import socket; socket.socket()",
      "import os; os.system('true')",
      "import subprocess; subprocess.run(['true'])",
    ])
      expect(await guarded(act), act).toEqual(failed("unsupported"));
  });

  it("RNF-30: past its memory, its time or its answer, it is too much", async () => {
    expect(await otherReading(list, "csv", { ...otherLimits, timeoutMs: 1 })).toEqual(failed("tooMuch"));
    expect(await otherReading(list, "csv", { ...otherLimits, bytes: 10 })).toEqual(failed("tooMuch"));
    expect(await guarded("'x' * (1 << 30)")).toEqual(failed("tooMuch"));
  });

  it("RNF-30: a file that unpacks to too much is not even given to it", async () => {
    expect(await otherReading(zipBomb(), "xlsx")).toEqual(failed("unsupported"));
  });

  it("RF-LP-22: without Python, or without its libraries, it says which", async () => {
    vi.stubEnv("PATH", "/nowhere");
    expect(await otherReading(list, "csv")).toEqual(failed("noPython"));
    vi.stubEnv("PATH", undefined);
    expect(await otherReading(list, "csv")).toEqual(failed("noPython"));
    vi.unstubAllEnvs();
    vi.spyOn(process, "cwd").mockReturnValue("/nowhere");
    expect(await otherReading(list, "csv")).toEqual(failed("noLibraries"));
  });

  it("RF-LP-10: a file with a password says so; what is no file of its kind, that it can not be opened", async () => {
    const real = (await vi.importActual<{ default: string }>("./readSheet.py?raw")).default;
    held.script = real.replace(
      "    import xlrd\n\n    book",
      '    raise ValueError("Workbook is encrypted")\n    book',
    );
    const book = { SheetNames: ["H"], Sheets: { H: xlsx.utils.aoa_to_sheet([["a"]]) } };
    const xls = xlsx.write(book, { type: "buffer", bookType: "xls" }) as Uint8Array;
    expect(await otherReading(xls, "xls")).toEqual(failed("protected"));
    held.script = null;
    expect(await otherReading(list, "xls")).toEqual(failed("unsupported"));
    expect(await otherReading(list, "xlsx")).toEqual(failed("unsupported"));
  });

  it("RNF-30: one that can not be started, or does not say why it stopped, is no reading", async () => {
    held.script = "raise SystemExit(7)";
    expect(await otherReading(Buffer.alloc(4_000_000), "csv")).toEqual(failed("unsupported"));
  });
});

it("ADR-0067 §5: the last reading is kept some minutes; a failure, never", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const read = vi.fn(async (): Promise<OtherReading> => ({ kind: "read", text: "{}" }));
  await keptReading("a", read);
  await keptReading("a", read);
  expect(read).toHaveBeenCalledTimes(1);
  await keptReading("b", read);
  vi.advanceTimersByTime(6 * 60_000);
  await keptReading("b", read);
  expect(read).toHaveBeenCalledTimes(3);
  read.mockResolvedValue({ kind: "failed", why: "tooMuch" });
  await keptReading("c", read);
  await keptReading("c", read);
  expect(read).toHaveBeenCalledTimes(5);
});
