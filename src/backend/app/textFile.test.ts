// RF-LP-10 RF-VP-07, ADR-0025 §2: which sign separates the columns of a .csv, for importing it and for seeing it: the one
// that cuts its rows alike in the whole file, whatever the descriptions have inside.
import { describe, expect, it } from "vitest";
import { readBook } from "./readBook";
import { sheetView } from "./sheetView";

const bytesOf = (text: string): Uint8Array => new TextEncoder().encode(text);
const imported = async (text: string): Promise<unknown> => (await readBook(bytesOf(text), "csv"))[0]?.rows;
const seen = async (text: string): Promise<unknown> =>
  (await sheetView(bytesOf(text), "csv"))[0]?.rows.map(({ cells }) => cells);

// Each file is read in a process of its own (sheetApart): slower than the default 5 s under a loaded machine.
describe("the columns of a .csv", { timeout: 20_000 }, () => {
  it("RF-LP-10 RF-VP-07: with «;», as Excel saves it in Spanish, the commas of the descriptions cut nothing", async () => {
    const text =
      "Cod;Desc;Precio\r\nA1;Tornillo, negro, 1/2;1.234,50\r\nA2;Tuerca, zinc, cabeza, 1/4;980,00\r\n";
    expect(await imported(text)).toEqual([
      ["Cod", "Desc", "Precio"],
      ["A1", "Tornillo, negro, 1/2", 1234.5],
      ["A2", "Tuerca, zinc, cabeza, 1/4", 980],
    ]);
    expect(await seen(text)).toEqual([
      ["Cod", "Desc", "Precio"],
      ["A1", "Tornillo, negro, 1/2", "1.234,50"],
      ["A2", "Tuerca, zinc, cabeza, 1/4", "980,00"],
    ]);
  });

  it("RF-LP-10: the whole file decides, not its start: a letterhead with commas does not", async () => {
    const letterhead = Array.from(
      { length: 30 },
      (_, at) => `Nota ${at}, con comas, muchas, y más, y más texto`,
    );
    const list = Array.from({ length: 60 }, (_, at) => `A${at};Caño, negro;${at},50`);
    const rows = (await imported([...letterhead, ...list].join("\n"))) as unknown[][];
    expect(rows[0]).toEqual(["Nota 0, con comas, muchas, y más, y más texto"]);
    expect(rows.at(-1)).toEqual(["A59", "Caño, negro", 59.5]);
  });

  it("RF-LP-10: with a comma, a tab or a bar too", async () => {
    const row = ["A1", "Tubo 3/4", 12.5];
    for (const sign of [",", "\t", "|"])
      expect(await imported(`Cod${sign}Desc${sign}Precio\nA1${sign}Tubo 3/4${sign}12.5`)).toEqual([
        ["Cod", "Desc", "Precio"],
        row,
      ]);
  });

  it("RF-LP-10: what goes in quotes cuts nothing, nor its line breaks; the inches of a text are no quotes", async () => {
    const quoted =
      'Cod,Desc,Precio\nA1,"Juego; 3; piezas\nen caja","1.234,50"\nA2,"Caño 1/2"" ; rosca; 1","2,5"';
    expect(await imported(quoted)).toEqual([
      ["Cod", "Desc", "Precio"],
      ["A1", "Juego; 3; piezas\nen caja", 1234.5],
      ["A2", 'Caño 1/2" ; rosca; 1', 2.5],
    ]);
    expect(await imported('A1;Caño 1/2", negro;10,5\nA2;Caño 3/4", zinc, 6 m;20,5')).toEqual([
      ["A1", 'Caño 1/2", negro', 10.5],
      ["A2", 'Caño 3/4", zinc, 6 m', 20.5],
    ]);
  });

  it("RF-LP-10: the file's own «sep=» rules; a single column stays whole", async () => {
    expect(await imported("sep=|\nA1|Tuerca; zinc|5\nA2|Clavo; 2|6")).toEqual([
      ["A1", "Tuerca; zinc", 5],
      ["A2", "Clavo; 2", 6],
    ]);
    expect(await imported("Uno\nDos")).toEqual([["Uno"], ["Dos"]]);
  });

  it("RF-LP-10: the sign that cuts more rows, and more columns on a tie: one more in each description is not it", async () => {
    const list = (sign: string): string =>
      ["Cod", "Desc", "Precio"].join(sign) +
      Array.from({ length: 9 }, (_, at) => `\nA${at}${sign}Caño; negro${sign}${at}.5`).join("");
    for (const sign of ["\t", "|", ","])
      expect(((await imported(list(sign))) as unknown[][])[3]).toEqual(["A2", "Caño; negro", 2.5]);
    // Without a header, and with as many commas in the prices and the texts as «;».
    expect(await imported("A1;Caño, negro, 6 m;1,5;2,5\nA2;Caño, zinc, 3 m;3,5;4,5")).toEqual([
      ["A1", "Caño, negro, 6 m", 1.5, 2.5],
      ["A2", "Caño, zinc, 3 m", 3.5, 4.5],
    ]);
  });

  it("RF-LP-10: a file that ends inside quotes is unreadable: its last products would be lost without notice", async () => {
    const text = 'Cod;Desc;Precio\nA1;"Caño negro;1,5\nA2;Caño zinc;2,5';
    for (const read of [imported, seen])
      await expect(read(text)).rejects.toMatchObject({ status: 422, code: "sheet_unreadable" });
    // Quotes that are not of a cell close nothing nor open anything.
    expect(await imported('A1;Caño 1/2";1,5\nA2;Caño,"negro;2,5')).toEqual([
      ["A1", 'Caño 1/2"', 1.5],
      ["A2", 'Caño,"negro', 2.5],
    ]);
  });
});
