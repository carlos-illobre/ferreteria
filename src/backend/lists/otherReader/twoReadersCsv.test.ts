// RF-LP-10 RF-LP-22 ADR-0067 §5: a .csv cut by each of the two programs in its own way, and compared.
import { describe, expect, it } from "vitest";
import * as xlsx from "xlsx";
import type { SheetViewTab } from "@backend/app/sheetView";
import { compareReaders } from "./compareReaders";
import { otherReading } from "./otherReading";
import type { OtherBook, RawTab } from "./rawTypes";

const reading = { timeout: 30_000 };

describe("a .csv (RF-LP-10)", reading, () => {
  const rawOf = (text: string): { raw: RawTab[]; seen: SheetViewTab[] } => {
    const book = xlsx.read(text, { type: "string", raw: true, FS: ";" } as never);
    const rows = xlsx.utils.sheet_to_json<string[]>(book.Sheets["Sheet1"] as xlsx.WorkSheet, {
      ...{ header: 1, raw: true, blankrows: true },
    });
    const raw = rows.map((cells, at): RawTab["rows"][number] => [
      at + 1,
      [...cells].map((cell = "", c) => [c, cell]),
    ]);
    const columns = [0, 1, 2].map((at) => ({ at, width: null }));
    const shown = raw.map(([n]) => ({ n, cells: [], numbers: [] }));
    return {
      raw: [{ name: "Sheet1", merges: [], rows: raw }],
      seen: [{ name: "Sheet1", columns, rows: shown, hiddenRows: 0, hiddenColumns: 0 }],
    };
  };
  const differ = async (text: string, bytes = Buffer.from(text, "utf8")): Promise<number> => {
    const other = await otherReading(bytes, "csv");
    return compareReaders({
      ...rawOf(text),
      other: JSON.parse((other as { text: string }).text) as OtherBook,
    }).length;
  };

  it("RF-LP-10: its separator, its quotes, its empty lines and its accents, in UTF-8 or as Windows writes them", async () => {
    const text = 'Código;Detalle;Precio\n\n00101;"Caño; 1/2"" x 3";1.234,50\nA2;Ñandú, rojo;20\n';
    expect(await differ(text)).toBe(0);
    expect(await differ(text, Buffer.from(text, "latin1"))).toBe(0);
  });

  it("RF-LP-10: one that says its separator", async () => {
    const other = await otherReading(Buffer.from("sep=|\nA;1|2\n"), "csv");
    const { tabs } = JSON.parse((other as { text: string }).text) as OtherBook;
    expect(tabs[0]?.rows).toEqual([
      [
        2,
        [
          [0, "A;1"],
          [1, "2"],
        ],
      ],
    ]);
  });

  it("RF-LP-10: a web page with the name of a sheet is not opened", async () => {
    const page = Buffer.from("<table><tr><td>A1</td><td>5</td></tr></table>");
    expect(await otherReading(page, "csv")).toEqual({ kind: "failed", why: "unsupported" });
  });
});
