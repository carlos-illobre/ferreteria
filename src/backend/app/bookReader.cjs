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

// What a text may be: a number written as here, or as in English; both, when it may be two different ones («1.234»).
const readingsOf = (text) => {
  const written = text.trim();
  if (written.replace(/\D/g, "").length > mostDigits) return {};
  return {
    here: here.test(written) ? Number(written.replaceAll(".", "").replace(",", ".")) : undefined,
    english: english.test(written) ? Number(written.replaceAll(",", "")) : undefined,
  };
};

// A doubtful one is read as here only when its column has others that can only be so, and none that can only be English;
// otherwise it stays as text: a wrong price is worse than a row that is not read.
const ownNumbers = (rows) => {
  const doubtful = [];
  const [asHere, asEnglish] = [new Set(), new Set()];
  const setNumber = (cell, value) => Object.assign(cell, { t: "n", v: value });
  const read = (cell, at) => {
    if (cell.t !== "s") return;
    // How a program says that a code is a text.
    const [, code] = /^="(.*)"$/.exec(cell.v) || [];
    if (code !== undefined) return void (cell.v = code);
    const { here: own, english: other } = readingsOf(cell.v);
    if (own === undefined && other === undefined) return;
    if (own === other) return void setNumber(cell, own);
    if (own !== undefined && other !== undefined) return void doubtful.push([cell, at, own]);
    (own === undefined ? asEnglish : asHere).add(at);
    setNumber(cell, own ?? other);
  };
  rows.forEach((cells) => cells.forEach(read));
  for (const [cell, at, own] of doubtful) if (asHere.has(at) && !asEnglish.has(at)) setNumber(cell, own);
};

globalThis.readSheet = (library, { data, type }, limits, add) => {
  const isText = type === "string";
  const book = library.read(data, { type, dense: true, raw: isText, sheetRows: limits.rows + 1 });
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
