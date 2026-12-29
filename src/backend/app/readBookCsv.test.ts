// RF-LP-10 RF-LP-03, ADR-0025 §1: the numbers of a .csv, where every cell is text: read as Argentina writes them, and left
// as text when they may be two different numbers. A wrong price is worse than a list that is not imported.
import { utils, write, type BookType } from "xlsx";
import { describe, expect, it } from "vitest";
import { readBook, type SheetCell } from "./readBook";
import { sheetLimits } from "./sheetLimits";

const rowsOf = async (text: string): Promise<SheetCell[][]> =>
  (await readBook(new TextEncoder().encode(text), "csv"))[0]?.rows ?? [];
// Each text in a column of its own, so none says anything of another.
const cellsOf = async (texts: string[]): Promise<SheetCell[] | undefined> =>
  (await rowsOf(texts.map((text) => `"${text}"`).join(";")))[0];

// Each file is read in a process of its own (sheetApart): slower than the default 5 s under a loaded machine.
describe("the numbers of a .csv", { timeout: 20_000 }, () => {
  it("RF-LP-03: «1.234,50» is 1234.5, with or without its thousands, never 1.2345", async () => {
    const written: [string, number][] = [
      ["1.234,50", 1234.5],
      ["1234,50", 1234.5],
      ["12.345.678,9", 12_345_678.9],
      ["12.345.678", 12_345_678],
      ["-12,5", -12.5],
      ["0,125", 0.125],
      [" 980 ", 980],
    ];
    expect(await cellsOf(written.map(([text]) => text))).toEqual(written.map(([, value]) => value));
  });

  it("RF-LP-10: a program that writes the point for the decimals is read too", async () => {
    expect(await cellsOf(["12.5", "1234.50", "1,234.50"])).toEqual([12.5, 1234.5, 1234.5]);
  });

  it("RF-LP-03: what may be two numbers stays as text: «1.234» is not guessed", async () => {
    expect(await cellsOf(["1.234", "1,234", "-12.500"])).toEqual(["1.234", "1,234", "-12.500"]);
  });

  it("RF-LP-03: with three of its column written as here, it is read like them", async () => {
    const text = "Nombre;Precio;Medida\nA1;1.234;1.234\nA2;980,50;12.5\nA3;2,125;x\nA4;12,5;y\nA5;7,00;z";
    expect(await rowsOf(text)).toEqual([
      ["Nombre", "Precio", "Medida"],
      ["A1", 1234, "1.234"],
      ["A2", 980.5, 12.5],
      ["A3", 2.125, "x"],
      ["A4", 12.5, "y"],
      ["A5", 7, "z"],
    ]);
  });

  it("RF-LP-03: a few stray cells prove nothing of a whole column", async () => {
    const column = async (doubtful: number, clear: number): Promise<SheetCell | undefined> => {
      const cells = [
        ...Array.from({ length: doubtful }, () => "1.234"),
        ...Array.from({ length: clear }, () => "9,5"),
      ];
      return (await rowsOf(cells.map((cell) => `${cell};x`).join("\n")))[0]?.[0];
    };
    expect(await column(1, 2)).toBe("1.234");
    expect(await column(30, 3)).toBe(1234);
    expect(await column(31, 3)).toBe("1.234");
  });

  it("RF-LP-11: a column of codes keeps them as written: «1.10» and «1.1» are two products", async () => {
    for (const title of ["Código", "Cod Articulo", "Producto_id", "CodigoBarra", "SKU", "Art."])
      expect(await rowsOf(`${title};Precio\n1.10;1,5\n1.1;2,5\n0012;3,5\n1234;4,5`)).toEqual([
        [title, "Precio"],
        ["1.10", 1.5],
        ["1.1", 2.5],
        ["0012", 3.5],
        ["1234", 4.5],
      ]);
    // Neither a price nor a quantity, though its title says of what.
    expect(await rowsOf("Precio por código;Art. por caja\n1,5;12")).toEqual([
      ["Precio por código", "Art. por caja"],
      [1.5, 12],
    ]);
  });

  it("RF-LP-03: a column that writes its decimals in both ways says nothing of the doubtful ones", async () => {
    expect(await rowsOf("1.234;a\n980,50;b\n1,5;c\n2,5;d\n12.5;e")).toEqual([
      ["1.234", "a"],
      [980.5, "b"],
      [1.5, "c"],
      [2.5, "d"],
      [12.5, "e"],
    ]);
  });

  it("RF-LP-11: only the header says which one is of codes: not a note over it nor a text among the prices", async () => {
    const text = "Código de cliente;Ref. 5\nCódigo;Precio\n1.10;1,5\n1.1;Ref. a confirmar\n1.2;2,5";
    expect((await rowsOf(text)).slice(1)).toEqual([
      ["Código", "Precio"],
      ["1.10", 1.5],
      ["1.1", "Ref. a confirmar"],
      ["1.2", 2.5],
    ]);
  });

  it("RF-LP-11: a parser may name its column of codes, whatever its title", async () => {
    const bytes = new TextEncoder().encode("N° interno;Precio\n1.10;1,5\n1.1;2,5");
    const [sheet] = await readBook(bytes, "csv", { ...sheetLimits, codeTitles: ["n° INTERNO"] });
    expect(sheet?.rows.slice(1)).toEqual([
      ["1.10", 1.5],
      ["1.1", 2.5],
    ]);
  });

  it("RF-LP-10: codes, dates and everything else stay as written", async () => {
    const texts = ["0012", "1/9/2026", "1/2", "21%", "$ 1.234,50", "1e5", "1.23,4", "012,5", "TRUE", "#N/A"];
    expect(await cellsOf(texts)).toEqual(texts);
    // How a program says that a code is a text; and more digits than a number keeps.
    expect(await rowsOf('="0012";12345678901234567890;x')).toEqual([["0012", "12345678901234567890", "x"]]);
  });

  it("RF-LP-10: a list exported as a web page is read by the same rule", async () => {
    const page = "<table><tr><td>0012</td><td>1.234,50</td><td>1.234</td></tr></table>";
    expect(await rowsOf(page)).toEqual([["0012", 1234.5, "1.234"]]);
  });

  it("RF-LP-03: a crossed-out price and the new one in a cell of a web page are never one number", async () => {
    const cells = [
      "<s>1500</s> 1200",
      "<s>1500</s>1200",
      "1.234<sup>50</sup>",
      "<b>15</b><i>,20</i>",
      "<b>980,50</b>",
    ];
    const [row] = await rowsOf(
      `<table><tr>${cells.map((cell) => `<td>${cell}</td>`).join("")}<td>7</td></tr></table>`,
    );
    expect(row).toEqual(["1500 1200", "1500 1200", "1.234 50", "15 ,20", 980.5, 7]);
  });

  it("RF-LP-10: a text document (RTF) is no list", async () => {
    const reading = rowsOf("{\\rtf1 {\\trowd\\cellx1000 A1\\cell\\row}}");
    await expect(reading).rejects.toMatchObject({ status: 422, code: "sheet_unreadable" });
  });

  it.each<BookType>(["xlsx", "biff8", "xlml"])(
    "RF-LP-10: in a %s a number is a number and a text, a text",
    async (bookType) => {
      const rows = [["1.234,50", 1234.5, "0012", "1234"]];
      const book = utils.book_new();
      utils.book_append_sheet(book, utils.aoa_to_sheet(rows), "Lista");
      const bytes = new Uint8Array(Buffer.from(write(book, { type: "buffer", bookType }) as Buffer));
      const kind = { xlsx: "xlsx", biff8: "xls" }[bookType as string] ?? "csv";
      expect((await readBook(bytes, kind as "csv"))[0]?.rows).toEqual(rows);
    },
  );
});
