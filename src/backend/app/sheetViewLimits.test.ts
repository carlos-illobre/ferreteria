// RNF-30 RF-VP-29, ADR-0059 §5 and §6: hostile or huge files opened to be seen: text stays text, and past a limit the
// sheet is refused.
import { CFB, utils, type CellObject } from "xlsx";
import { describe, expect, it } from "vitest";
import { sheetLimits } from "./sheetLimits";
import { sheetView } from "./sheetView";
import { bookOf, bytesOf, seenTab, sheetOf, textsOf } from "./sheetViewFixtures";

const refused = async (reading: Promise<unknown>): Promise<void> => {
  await expect(reading).rejects.toMatchObject({ status: 422, code: "sheet_unreadable" });
};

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

  it("RNF-30, RF-VP-29: a file of as much as each limit is seen; one more, or no time, and it is refused", async () => {
    const file = new TextEncoder().encode("a,b,c\nd,e,f\ng,h,i");
    const most = { rows: 3, columns: 3, cells: 9, letters: 15, tabs: 1 };
    await expect(sheetView(file, "csv", { ...sheetLimits, ...most })).resolves.toHaveLength(1);
    const past = Object.entries(most).map(([limit, value]) => ({ [limit]: value - 1 }));
    for (const limit of [...past, { timeoutMs: 1 }])
      await refused(sheetView(file, "csv", { ...sheetLimits, ...limit }));
  });

  it("RNF-30: the limits are for all the tabs of the file together", async () => {
    const file = bytesOf(bookOf({ Uno: sheetOf([["a"], ["b"]]), Dos: sheetOf([["c"], ["d"]]) }));
    for (const [limit, together] of Object.entries({ tabs: 2, rows: 4, cells: 4, letters: 10 })) {
      await expect(sheetView(file, "xlsx", { ...sheetLimits, [limit]: together })).resolves.toHaveLength(2);
      await refused(sheetView(file, "xlsx", { ...sheetLimits, [limit]: together - 1 }));
    }
  });

  it("RNF-30: a number with a format of a thousand digits is one more cell", async () => {
    const sheet = sheetOf(Array.from({ length: 2000 }, () => [1.5]));
    for (let row = 1; row <= 2000; row += 1) (sheet[`A${row}`] as CellObject).z = "0".repeat(1000);
    const tab = await seenTab(sheet);
    expect(tab.rows).toHaveLength(2000);
    expect(tab.rows[0]?.cells).toEqual(["2".padStart(1000, "0")]);
  });

  it("RNF-30: a cell millions of columns away is past the limit, and it is known at once", async () => {
    const zip = CFB.read(Buffer.from(bytesOf(bookOf({ Lista: sheetOf([["a", "b"]]) }))), { type: "buffer" });
    const path = "/xl/worksheets/sheet1.xml";
    const xml = Buffer.from((CFB.find(zip, path) as { content: Uint8Array }).content).toString();
    CFB.utils.cfb_add(zip, path, Buffer.from(xml.replace('r="B1"', 'r="ZZZZZ1"')));
    const bytes = new Uint8Array(CFB.write(zip, { fileType: "zip", type: "buffer" }) as Buffer);
    await refused(sheetView(bytes, "xlsx", { ...sheetLimits, timeoutMs: 15_000 }));
  });

  it("RNF-30: a sheet that says how wide its columns are over and over is refused before reading it", async () => {
    const zip = CFB.read(Buffer.from(bytesOf(bookOf({ Lista: sheetOf([["a"]]) }))), { type: "buffer" });
    const path = "/xl/worksheets/sheet1.xml";
    const xml = Buffer.from((CFB.find(zip, path) as { content: Uint8Array }).content).toString();
    const seen = async (times: number): Promise<unknown> => {
      const cols = '<col min="1" max="16384" width="9"/>'.repeat(times);
      CFB.utils.cfb_add(
        zip,
        path,
        Buffer.from(xml.replace("<sheetData>", `<cols>${cols}</cols><sheetData>`)),
      );
      return sheetView(new Uint8Array(CFB.write(zip, { fileType: "zip", type: "buffer" }) as Buffer), "xlsx");
    };
    await expect(seen(1)).resolves.toHaveLength(1);
    await refused(seen(2));
  });

  it("RF-LP-10, RF-VP-14: a web page saved as .csv is no list: what it hides is not seen", async () => {
    const page = "<table><tr><td>a</td></tr><tr style='display:none'><td>costo</td></tr></table>";
    for (const text of [page, `\n  <html><body>${page}`])
      await refused(sheetView(new TextEncoder().encode(text), "csv"));
  });

  it("RNF-30: a sheet almost empty, with one row very far, takes as little as it has", async () => {
    const sheet = utils.sheet_add_aoa(sheetOf([["a"]]), [["b"]], { origin: `A${sheetLimits.rows}` });
    const { rows } = await seenTab(sheet);
    const last = sheetLimits.rows;
    expect(rows.map(({ n }) => n)).toEqual([1, last - 3, last - 2, last - 1, last]);
  });
});
