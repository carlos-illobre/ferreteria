// ADR-0025 §1, RNF-30: a supplier's file as plain cells, for the parsers. It runs in the process apart (sheetApart); the
// `add` it gets counts what is answered against the limits, and stops. A row ends at its last written cell: a sheet may
// say it is far wider, for one cell with a color, and those empty ones are not read.
// In a .csv, or in a list exported as a web page, every cell is text: SheetJS would guess its numbers as in English
// («1.234,50», 1.2345), so it does not, and they are read here (ownNumbers).
const isEmpty = (cell) => !cell || cell.v === undefined || cell.v === null || cell.t === "e";

const rowReader =
  ({ utils }, add) =>
  (sheet, from, r) => {
    const cells = sheet["!data"][r] || [];
    let end = cells.length;
    while (end > from && isEmpty(cells[end - 1])) end -= 1;
    if (end <= from) return [];
    add("cells", end - from);
    const range = { s: { r, c: from }, e: { r, c: end - 1 } };
    const [row] = utils.sheet_to_json(sheet, { header: 1, raw: true, defval: null, range });
    for (const cell of row) if (typeof cell === "string") add("letters", cell.length);
    return row;
  };

const numberWith = (thousands, decimal) =>
  new RegExp(`^-?(?:0|[1-9]\\d*|[1-9]\\d{0,2}(?:\\${thousands}\\d{3})+)(?:\\${decimal}\\d+)?$`);
const here = numberWith(".", ",");
const english = numberWith(",", ".");
// The digits a number keeps.
const mostDigits = 15;

// What a text is: a number that can only be so, written as here or as in English; a doubtful one («1.234» may be two
// different numbers), with its value as here; or, undefined, not a number.
const readingOf = (text) => {
  const written = text.trim();
  if (written.replace(/\D/g, "").length > mostDigits) return undefined;
  const own = here.test(written) ? Number(written.replaceAll(".", "").replace(",", ".")) : undefined;
  const other = english.test(written) ? Number(written.replaceAll(",", "")) : undefined;
  if (own === undefined) return other === undefined ? undefined : { kind: "english", value: other };
  if (other === undefined) return { kind: "here", value: own };
  return { kind: own === other ? "whole" : "doubtful", value: own };
};

// The title of a column of codes («Cod Articulo», «Producto_id», «SKU»), and not of what a code costs or a box brings.
const isCodeTitle = (text) => {
  const words = text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z]+/gi, " ")
    .trim()
    .toLowerCase();
  return (
    /^(?:cod[a-z]*|sku|ref|referencia|art|articulo|ean|id)\b|\bid$/.test(words) &&
    !/precio|caja|bulto|cant/.test(words)
  );
};

// How many of a column prove how it writes its decimals: a stray cell proves nothing.
const fewestClear = 3;
const doubtfulPerClear = 10;

// The cells of a column as numbers. A doubtful one is read as here only when enough others of its column can only be so,
// and none can only be English; otherwise it stays as text: a wrong price is worse than a row that is not read. A code
// stays as written: «1.10» and «1.1» are two products.
const columnNumbers = (cells) => {
  if (cells.some(({ v }) => isCodeTitle(v))) return;
  const count = { here: 0, english: 0, whole: 0, doubtful: 0 };
  const read = cells.flatMap((cell) => {
    const reading = readingOf(cell.v);
    if (!reading) return [];
    count[reading.kind] += 1;
    return [{ cell, ...reading }];
  });
  const isProved =
    !count.english && count.here >= fewestClear && count.here * doubtfulPerClear >= count.doubtful;
  for (const { cell, kind, value } of read)
    if (kind !== "doubtful" || isProved) Object.assign(cell, { t: "n", v: value });
};

const ownNumbers = (rows) => {
  const columns = new Map();
  const add = (cell, at) => {
    if (cell.t !== "s") return;
    // How a program says that a code is a text.
    const [, code] = /^="(.*)"$/.exec(cell.v) || [];
    if (code !== undefined) return void (cell.v = code);
    if (!columns.has(at)) columns.set(at, []);
    columns.get(at).push(cell);
  };
  rows.forEach((cells) => cells.forEach(add));
  for (const cells of columns.values()) columnNumbers(cells);
};

globalThis.readSheet = (library, { data, type, separator }, limits, add) => {
  const isText = type === "string";
  const book = library.read(data, {
    type,
    dense: true,
    raw: isText,
    FS: separator,
    sheetRows: limits.rows + 1,
  });
  if (book.bookType === "rtf") throw new Error("A text document, not a list.");
  // The other formats that are text (an Excel 2003 XML) say which cells are numbers.
  const isGuessed = isText && [undefined, "html"].includes(book.bookType);
  const readRow = rowReader(library, add);
  return book.SheetNames.map((name) => {
    add("tabs", 1);
    add("letters", name.length);
    const sheet = book.Sheets[name];
    if (!sheet || !sheet["!ref"]) return { name, rows: [] };
    if (isGuessed) ownNumbers(sheet["!data"]);
    const { s, e } = library.utils.decode_range(sheet["!ref"]);
    const length = e.r - s.r + 1;
    add("rows", length);
    return { name, rows: Array.from({ length }, (_, at) => readRow(sheet, s.c, s.r + at)) };
  });
};
