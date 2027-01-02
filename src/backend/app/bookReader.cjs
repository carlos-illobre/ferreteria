// ADR-0025 §1, RNF-30: a supplier's file as plain cells, for the parsers. It runs in the process apart (sheetApart); the
// `add` it gets counts what is answered against the limits, and stops. A row ends at its last written cell: a sheet may
// say it is far wider, for one cell with a color, and those empty ones are not read.
// In a .csv, or in a list exported as a web page, every cell is text: SheetJS would guess its numbers as in English
// («1.234,50», 1.2345), so it does not, and they are read here (ownNumbers).
const isEmpty = (cell) => !cell || cell.v === undefined || cell.v === null || cell.t === "e";

// A code the sheet shows with zeros in front («00101») and keeps as a number (101) is the text it shows.
const keepZeros = (cell) => {
  if (!cell || cell.t !== "n" || !/^0\d+$/.test(cell.w) || Number(cell.w) !== cell.v) return;
  Object.assign(cell, { t: "s", v: cell.w });
};

// An amount the sheet shows in another currency («U$S 12,50», «€ 3») says so only in its format: as a text it keeps it. With four
// decimals, it can only be read in one way.
const foreign = /u\$s|us\$|usd|u\$d|€|eur|r\$|brl|£|gbp/i;
const keepCurrency = (cell) => {
  if (!cell || cell.t !== "n" || !cell.z || !foreign.test(cell.z)) return;
  const [mark] = foreign.exec(cell.z);
  Object.assign(cell, { t: "s", v: `${/^u/i.test(mark) ? "USD" : mark} ${cell.v.toFixed(4)}` });
};

const rowReader =
  ({ utils }, add) =>
  (sheet, from, r) => {
    const cells = sheet["!data"][r] || [];
    let end = cells.length;
    while (end > from && isEmpty(cells[end - 1])) end -= 1;
    if (end <= from) return [];
    add("cells", end - from);
    for (let c = from; c < end; c += 1) {
      keepZeros(cells[c]);
      keepCurrency(cells[c]);
    }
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

const wordsOf = (text) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .replace(/[^a-z]+/gi, " ")
    .trim()
    .toLowerCase();

// The title of a column of codes: the one a parser names, or a usual one («Cod Articulo», «Producto_id», «SKU»), and not of
// what a code costs or a box brings.
const codeTitle = (titles) => {
  const known = new Set(titles.map(wordsOf).filter(Boolean));
  // Most cells are numbers: they are not looked at.
  const isNamed = (text) => text.length <= 40 && /\p{L}/u.test(text) && known.has(wordsOf(text));
  const isUsual = (text) => {
    if (text.length > 40) return false;
    const words = wordsOf(text);
    return (
      /^(?:cod[a-z]*|sku|ref|referencia|art|articulo|ean|id)\b|\bid$/.test(words) &&
      !/precio|caja|bulto|cant/.test(words)
    );
  };
  return { isNamed, isTitle: (text) => isNamed(text) || isUsual(text) };
};

// The columns of codes, by the header. A row with the title a parser names is always one, wherever it is, and there may be
// more than one. Without any, of the rows over the numbers that have a usual title, the one with more cells, the last on a
// tie: a note over it, or a text among the prices, says nothing.
const codeColumnsOf = (rows, { isNamed, isTitle }) => {
  const named = new Set();
  let [usual, hasNumbers] = [[], false];
  const titled = (texts) => texts.flatMap(([text, at]) => (isTitle(text) ? [at] : []));
  rows.forEach((cells) => {
    const texts = [];
    cells.forEach((cell, at) => cell.t === "s" && cell.v.trim() && texts.push([cell.v, at]));
    if (texts.some(([text]) => isNamed(text))) titled(texts).forEach((at) => named.add(at));
    if (hasNumbers) return;
    hasNumbers = texts.some(([text]) => readingOf(text));
    if (!hasNumbers && texts.length >= usual.length && titled(texts).length) usual = texts;
  });
  return named.size ? named : new Set(titled(usual));
};

// A quote out of place takes the rest of its row and the next ones into one cell, with its line breaks and separators. A
// cell with two lines cut in columns is that: its row says another's price, so it goes too. With the separators in one
// line it may be a text written like that: the row stays, and it is told.
const dropSwallowed = (rows, separator) => {
  let lost = 0;
  rows.forEach((cells, r) => {
    for (const cell of cells) {
      if (!cell || cell.t !== "s" || !/[\r\n]/.test(cell.v) || !cell.v.includes(separator)) continue;
      const cut = cell.v.split(/[\r\n]+/).map((line) => line.split(separator).length - 1);
      const lines = cut.filter(Boolean).length;
      if (lines > 1) rows[r] = [];
      lost += lines > 1 ? lines : Number(Math.max(...cut) > 1);
    }
  });
  return lost;
};

// How many of a column prove how it writes its decimals: a stray cell proves nothing.
const fewestClear = 3;
const doubtfulPerClear = 10;

// The cells of a column as numbers. A doubtful one is read as here only when enough others of its column can only be so,
// and none can only be English; otherwise it stays as text: a wrong price is worse than a row that is not read. A code
// stays as written: «1.10» and «1.1» are two products.
const columnNumbers = (cells) => {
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

const ownNumbers = (rows, titles) => {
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
  const codes = codeColumnsOf(rows, titles);
  for (const [at, cells] of columns) if (!codes.has(at)) columnNumbers(cells);
};

globalThis.readSheet = (library, { data, type, separator }, limits, add) => {
  const isText = type === "string";
  const book = library.read(data, {
    type,
    dense: true,
    raw: isText,
    cellNF: true,
    FS: separator,
    sheetRows: limits.rows + 1,
  });
  // ADR-0067 §5: the cells as they are in the file, before anything of them is understood.
  if (globalThis.takeRaw) globalThis.takeRaw(book);
  if (book.bookType === "rtf") throw new Error("A text document, not a list.");
  // The other formats that are text (an Excel 2003 XML) say which cells are numbers.
  const isGuessed = isText && [undefined, "html"].includes(book.bookType);
  const titles = codeTitle(limits.codeTitles || []);
  const readRow = rowReader(library, add);
  return book.SheetNames.map((name) => {
    add("tabs", 1);
    add("letters", name.length);
    const sheet = book.Sheets[name];
    if (!sheet || !sheet["!ref"]) return { name, rows: [] };
    const lostRows = separator ? dropSwallowed(sheet["!data"], separator) : 0;
    if (isGuessed) ownNumbers(sheet["!data"], titles);
    const { s, e } = library.utils.decode_range(sheet["!ref"]);
    const length = e.r - s.r + 1;
    add("rows", length);
    const rows = Array.from({ length }, (_, at) => readRow(sheet, s.c, s.r + at));
    // Where the first row and column are in the file, when they are not its first.
    const start = s.r || s.c ? { start: { row: s.r, column: s.c } } : {};
    return { name, rows, ...start, ...(lostRows ? { lostRows } : {}) };
  });
};
