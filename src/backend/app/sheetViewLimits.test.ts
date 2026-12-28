// RNF-30 RF-VP-29, ADR-0059 §5 and §6: hostile or huge files opened to be seen: text stays text, and past a limit the
// sheet is refused.
import { CFB } from "xlsx";
import { describe, expect, it } from "vitest";
import { sheetLimits } from "./sheetLimits";
import { sheetView } from "./sheetView";
import { bookOf, bytesOf, seenTab, sheetOf, textsOf } from "./sheetViewFixtures";

// Each file is read in a process of its own (sheetApart): slower than the default 5 s under a loaded machine.
describe("sheetView, hostile and huge files", { timeout: 20_000 }, () => {
  it("ADR-0059 §5: HTML and formulas in a cell are only text", async () => {
    const texts = ["<img src=x onerror=alert(1)>", '=HYPERLINK("http://ejemplo.com")'];
    expect(textsOf(await seenTab(sheetOf([texts])))).toEqual([texts]);
  });

  it("RNF-30, ADR-0059 §6: a sheet that says it takes a million rows is read by its cells", async () => {
    const zip = CFB.read(Buffer.from(bytesOf(bookOf({ Lista: sheetOf([["a"]]) }))), { type: "buffer" });
    const file = CFB.find(zip, "/xl/worksheets/sheet1.xml") as { content: Uint8Array };
    const claimed = Buffer.from(file.content).toString().replace('ref="A1"', 'ref="A1:XFD1048576"');
    CFB.utils.cfb_add(zip, "/xl/worksheets/sheet1.xml", Buffer.from(claimed));
    const [tab] = await sheetView(
      new Uint8Array(CFB.write(zip, { fileType: "zip", type: "buffer" }) as Buffer),
      "xlsx",
    );
    expect(claimed).toContain("XFD1048576");
    expect(tab).toMatchObject({ columns: [{ at: 0 }], rows: [{ n: 1, cells: ["a"] }] });
  });

  it("RNF-30, ADR-0059 §6: a cell too long is cut", async () => {
    const [tab] = await sheetView(new TextEncoder().encode("x".repeat(50)), "csv", {
      ...sheetLimits,
      cellLetters: 10,
    });
    expect(tab?.rows[0]?.cells).toEqual(["x".repeat(10)]);
  });

  it.each([
    ["rows", { rows: 2 }],
    ["columns", { columns: 2 }],
    ["cells", { cells: 5 }],
    ["time", { timeoutMs: 1 }],
  ])("RNF-30, RF-VP-29: one past the limit of %s is refused", async (_, limit) => {
    const file = new TextEncoder().encode("a,b,c\nd,e,f\ng,h,i");
    const reading = sheetView(file, "csv", { ...sheetLimits, ...limit });
    await expect(reading).rejects.toMatchObject({ status: 422, code: "sheet_unreadable" });
  });
});
