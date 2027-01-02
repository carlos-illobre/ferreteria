// RF-LP-11, ADR-0025 §1 and §2: the codes of a .csv stay as they are written, in the column its header says.
import { describe, expect, it } from "vitest";
import { utils, write } from "xlsx";
import { readBook, type SheetCell } from "./readBook";
import { sheetLimits } from "./sheetLimits";

const rowsOf = async (text: string): Promise<SheetCell[][]> =>
  (await readBook(new TextEncoder().encode(text), "csv"))[0]?.rows ?? [];

// Each file is read in a process of its own (sheetApart): slower than the default 5 s under a loaded machine.
describe("the codes of a .csv", { timeout: 20_000 }, () => {
  it("RF-LP-11: a code an .xlsx shows with zeros in front is the one it shows; a price stays a number", async () => {
    const sheet = utils.aoa_to_sheet([
      ["Código", "Precio"],
      [101, 250],
    ]);
    Object.assign(sheet["A2"] as object, { z: "00000" });
    Object.assign(sheet["B2"] as object, { z: "0.00" });
    const bytes = write({ SheetNames: ["Lista"], Sheets: { Lista: sheet } }, { type: "buffer" }) as Buffer;
    expect((await readBook(bytes, "xlsx"))[0]?.rows[1]).toEqual(["00101", 250]);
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

  it("RF-LP-11: the title a parser names is a header wherever it is, with a number in it, and more than once", async () => {
    const text = "Interno;2026\n1.10;1,5\n1.1;2,5\n;\nOtra;Interno;Precio nuevo\nx;2.10;3,5\nx;2.1;4,5";
    const [sheet] = await readBook(new TextEncoder().encode(text), "csv", {
      ...sheetLimits,
      codeTitles: ["Interno"],
    });
    const codes = sheet?.rows.flatMap((row) =>
      row.filter((cell) => typeof cell === "string" && /^\d\.\d+$/.test(cell)),
    );
    expect(codes).toEqual(["1.10", "1.1", "2.10", "2.1"]);
  });

  it("RF-LP-03: once the numbers start, a usual title is no header any more", async () => {
    const text = "Nombre;Precio\nA;1,5\nB;2,5\nNota;Ref. a confirmar;sin stock\nC;3,5";
    expect((await rowsOf(text)).map((row) => row[1])).toEqual(["Precio", 1.5, 2.5, "Ref. a confirmar", 3.5]);
  });
});
