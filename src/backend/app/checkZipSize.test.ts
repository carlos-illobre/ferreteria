// RNF-30, ADR-0043 §5: a zip is measured by what will be read of it: one whose index and headers disagree is refused; one
// written by any honest program is not.
import { describe, expect, it } from "vitest";
import { checkZipSize } from "./checkZipSize";
import { longSizes, lyingZip, type LyingEnd, type LyingEntry } from "./lyingZip";
import { sheetLimits } from "./sheetLimits";

const content = new Uint8Array(Buffer.from("Código;Detalle;Precio\n".repeat(40)));
const measured = (entry: Partial<LyingEntry> = {}, end?: LyingEnd): Promise<void> =>
  checkZipSize(lyingZip([{ content }, { content, ...entry }], end), sheetLimits);
const long = longSizes(5, content.length);

describe("checkZipSize", () => {
  it.each<[string, Partial<LyingEntry>]>([
    ["deflated", {}],
    ["stored", { isStored: true }],
    ["written without knowing its sizes", { isStreamed: true, header: { packed: 0, unpacked: 0 } }],
    ["with its long sizes too", { isStored: true, ...both(longSizes(content.length, content.length)) }],
    ["with other extra facts", both(new Uint8Array([0x55, 0x54, 1, 0, 0]))],
  ])("RF-LP-10: a file %s is measured", async (_, entry) => {
    await expect(measured(entry)).resolves.toBeUndefined();
  });

  it.each<[string, Partial<LyingEntry>]>([
    ["the index says it is stored", { index: { method: 0 } }],
    ["the header says it is stored", { header: { method: 0 } }],
    ["another packed size", { index: { packed: 5 } }],
    ["another unpacked size", { header: { unpacked: 5 } }],
    ["another size, though it was not known", { isStreamed: true, header: { packed: 5 } }],
    ["long sizes only in the index", { index: { extra: long } }],
    ["long sizes only in the header", { header: { extra: long } }],
    ["half of its long sizes", both(longSizes(5, 5, true))],
    ["not the size both say", { index: { unpacked: 5 }, header: { unpacked: 5 } }],
  ])("RNF-30: a file is refused with %s", async (_, entry) => {
    await expect(measured(entry)).rejects.toThrow();
  });

  it("RNF-30: a long size of 0 says nothing: the short one is the one read", async () => {
    const extra = longSizes(0, 0);
    await expect(measured({ isStored: true, ...both(extra) })).resolves.toBeUndefined();
    const lies = { packed: 0, unpacked: 0, extra };
    await expect(measured({ isStored: true, index: lies, header: { extra } })).rejects.toThrow();
  });

  it("RNF-30: a zip that says two different counts of files, or whose end is cut, is refused", async () => {
    await expect(measured({}, { count: 1 })).rejects.toThrow();
    await expect(measured({}, { cut: 4 })).rejects.toThrow();
  });

  it("RNF-30: an end two bytes short, that SheetJS takes, is measured like any other", async () => {
    await expect(measured({}, { cut: 2 })).resolves.toBeUndefined();
    const zip = lyingZip([{ content }], { cut: 2 });
    await expect(checkZipSize(zip, { ...sheetLimits, unzippedBytes: 100 })).rejects.toThrow();
  });

  it.each(["Index.zip", "copia/INDEX.ZIP", "Index/Document.iwa", "/index\\\\tables.iwa", "Ind\u0001ex.zip"])(
    "RNF-30: a zip with %j, packed in its own way inside, cannot be measured: it is refused",
    async (name) => {
      await expect(measured({ name })).rejects.toThrow();
    },
  );

  it("RF-LP-10: the names of an .xlsx's files are not taken for those", async () => {
    await expect(measured({ name: "xl/worksheets/sheet1.xml" })).resolves.toBeUndefined();
  });

  it("RNF-30: the files are measured together", async () => {
    const zip = lyingZip([{ content }, { content }]);
    const limits = { ...sheetLimits, unzippedBytes: content.length * 2 };
    await expect(checkZipSize(zip, limits)).resolves.toBeUndefined();
    await expect(checkZipSize(zip, { ...limits, unzippedBytes: limits.unzippedBytes - 1 })).rejects.toThrow();
  });
});

function both(extra: Uint8Array): Partial<LyingEntry> {
  return { index: { extra }, header: { extra } };
}
