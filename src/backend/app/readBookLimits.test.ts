// RNF-30, RF-CF-17: by default a supplier's sheet is read within securityLimits: its .xlsx may unpack to
// sheetUnzippedBytes and no more, and the reader runs apart with sheetReaderMb of memory and sheetReaderSeconds.
import { spawn } from "node:child_process";
import { CFB } from "xlsx";
import { afterEach, describe, expect, it, vi } from "vitest";
import { securityLimits } from "@shared/security/securityLimits";
import { checkZipSize } from "./checkZipSize";
import { readBook } from "./readBook";
import { sheetLimits } from "./sheetLimits";

vi.mock("node:child_process", { spy: true });

afterEach(() => {
  vi.restoreAllMocks();
});

// A zip whose one file is stored as is (no compression, so its size is not 100 times the zip's).
const storedZip = (size: number): Uint8Array => {
  const zip = CFB.utils.cfb_new({ type: "zip" } as never);
  CFB.utils.cfb_add(zip, "xl/sharedStrings.xml", Buffer.alloc(size, "x"));
  return new Uint8Array(CFB.write(zip, { fileType: "zip", compression: false, type: "buffer" }) as Buffer);
};

describe("the sheet reader's own limits", { timeout: 20_000 }, () => {
  it("RNF-30, RF-CF-17: an .xlsx unpacks to sheetUnzippedBytes, not one byte more", async () => {
    const { sheetUnzippedBytes } = securityLimits;
    await expect(checkZipSize(storedZip(sheetUnzippedBytes), sheetLimits)).resolves.toBeUndefined();
    await expect(checkZipSize(storedZip(sheetUnzippedBytes + 1), sheetLimits)).rejects.toThrow();
  });

  it("RNF-30, RF-CF-17: the reader gets sheetReaderMb of memory and is stopped after sheetReaderSeconds", async () => {
    const timers = vi.spyOn(globalThis, "setTimeout");
    await readBook(new TextEncoder().encode("Código,Precio\nA1,12.5"), "csv");
    expect(vi.mocked(spawn).mock.calls[0]?.[1]).toContain(
      `--max-old-space-size=${securityLimits.sheetReaderMb}`,
    );
    expect(timers).toHaveBeenCalledWith(expect.any(Function), securityLimits.sheetReaderSeconds * 1000);
  });
});
