// RF-VP-07 RF-VP-13 to RF-VP-15, ADR-0059 §1, §2 and §6: a supplier's file as it is seen. It runs in the process apart
// (sheetApart), under its memory and its time: every cell is written here, so no file makes the server itself work. The
// `add` it gets counts what is answered against the limits, and stops.
const two = (value) => String(value).padStart(2, "0");

// A date's parts that its format shows: day/month/year, month/year, day/month, the time, or a day with its time. Without
// a day nor a year, the «m» next to the hours are minutes.
const dateText = (letters, { y, m, d, H, M }) => {
  const hasTime = letters.includes("h");
  const isDay = /[dy]/.test(letters) || !hasTime;
  const day = isDay
    ? [
        ["d", two(d)],
        ["m", two(m)],
        ["y", String(y)],
      ].filter(([letter]) => letters.includes(letter))
    : [];
  return [day.map(([, text]) => text).join("/"), hasTime ? `${two(H)}:${two(M)}` : ""]
    .filter(Boolean)
    .join(" ");
};

// A format's letters, without its quoted texts, its escapes nor its brackets (a locale, a color); null when it is no date.
const formatReader = (SSF) => {
  const known = new Map();
  return (format) => {
    if (!known.has(format)) {
      const letters = format.toLowerCase().replace(/"[^"]*"|\\.|\[[^\]]*\]/g, "");
      known.set(format, SSF.is_date(format) ? letters : null);
    }
    return known.get(format);
  };
};

// SheetJS writes «1,234.50»: the marks before a digit change places.
const swapMarks = (text) => text.replace(/[.,](?=\d)/g, (mark) => (mark === "," ? "." : ","));

// On one line, without the marks that turn a text's direction (S5 UI-3).
const plainText = (text) =>
  text
    .replace(/[\u200E\u200F\u202A-\u202E\u2066-\u2069]/g, "")
    .replace(/\s+/g, " ")
    .trim();

// RF-VP-15: a text that is an amount («$ 1.234,50», «21%», «€ 45,00», «USD 5», «(1.234,50)») counts as a number; in a CSV,
// where everything is text, so does a whole number that does not start with zero.
const currency = "U\\$S|US\\$|AR\\$|USD|ARS|EUR|[$€]";
const amount = new RegExp(`^(?:${currency}|[-+(\\s])*\\d[\\d.,]*\\s*(?:%|${currency})?\\s*\\)?$`, "i");
const surelyAmount = new RegExp(`${currency}|%|\\d[.,]\\d`, "i");
const isAmount = (text, isCsv) =>
  amount.test(text) && (surelyAmount.test(text) || (isCsv && /^[1-9]\d*$/.test(text)));

const words = { true: "VERDADERO", false: "FALSO" };

// A whole number without a format goes with all its digits: a barcode as «7,79E+12» is of no use.
const numberText = (cell) =>
  Number.isInteger(cell.v) && (cell.z || "General") === "General"
    ? String(cell.v)
    : swapMarks(String(cell.w));

const cellWriter = (SSF, limits, isCsv) => {
  const lettersOf = formatReader(SSF);
  const dateOf = (cell) => {
    const letters = cell.z ? lettersOf(cell.z) : null;
    const date = letters === null ? null : SSF.parse_date_code(cell.v);
    return date ? dateText(letters, date) : null;
  };
  // Its text and whether it is a number; an empty text is no cell.
  return (cell) => {
    if (cell.v === undefined || cell.v === null) return ["", false];
    if (cell.t === "b") return [words[cell.v], false];
    if (cell.t === "n") {
      const date = dateOf(cell);
      return date === null ? [plainText(numberText(cell).slice(0, limits.cellLetters)), true] : [date, false];
    }
    const text = plainText(String(cell.t === "e" ? cell.w : cell.v).slice(0, limits.cellLetters));
    return [text, isAmount(text, isCsv)];
  };
};

// What the supplier hid, also by giving it no height or no width.
const isHidden = (facts) =>
  Boolean(facts) && (Boolean(facts.hidden) || [facts.hpt, facts.hpx, facts.width, facts.wpx].includes(0));

// The columns of a tab: the place of each among the visible ones, null for a hidden one.
const placesOf = (columnFacts, count) => {
  let next = 0;
  return Array.from({ length: count }, (_, at) => (isHidden(columnFacts[at]) ? null : next++));
};

// Only the cells there are, from left to right: a row may have its last one millions of columns away.
const eachCell = (cells, many, use) => {
  if (cells.length > many) for (const at of Object.keys(cells)) use(cells[at], Number(at));
  else cells.forEach(use);
};

const rowReader = (write, places) => (n, cells) => {
  const row = { n, cells: [], numbers: [], last: 0 };
  eachCell(cells, places.length, (cell, at) => {
    const [text, isNumber] = write(cell);
    if (text === "") return;
    if (at >= places.length) throw new Error("Too many columns.");
    row.last = at + 1;
    const place = places[at];
    if (place === null) return;
    while (row.cells.length < place) row.cells.push("");
    row.cells.push(text);
    if (isNumber) row.numbers.push(place);
  });
  return row;
};

// Empty rows before a written one: at most so many are sent; the number of the row says how many there were.
const blankRows = 3;

const tabReader = (write, limits, add) => (name, sheet) => {
  const data = sheet["!data"] || [];
  if (data.length > limits.rows) throw new Error("Too many rows.");
  const [rowFacts, columnFacts] = [sheet["!rows"] || [], sheet["!cols"] || []];
  const places = placesOf(columnFacts, limits.columns);
  const readRow = rowReader(write, places);
  const rows = [];
  let [width, hiddenRows, before] = [0, 0, null];
  const send = ({ n, cells, numbers }) => {
    add("rows", 1);
    add("cells", cells.length);
    for (const text of cells) add("letters", text.length);
    rows.push({ n, cells, numbers });
  };
  data.forEach((cells, r) => {
    const row = readRow(r + 1, cells || []);
    if (!row.last) return;
    width = Math.max(width, row.last);
    if (isHidden(rowFacts[r])) return void (hiddenRows += 1);
    if (before !== null)
      for (let n = Math.max(before + 1, row.n - blankRows); n < row.n; n += 1)
        if (!isHidden(rowFacts[n - 1])) send({ n, cells: [], numbers: [] });
    send(row);
    before = row.n;
  });
  const columns = places
    .slice(0, width)
    .flatMap((place, at) => (place === null ? [] : [{ at, width: (columnFacts[at] || {}).wpx ?? null }]));
  return { name, columns, rows, hiddenRows, hiddenColumns: width - columns.length };
};

// SheetJS only says what is hidden along with the cells' fills, and a file without fills makes it fail inside, quietly but
// slowly, on every cell: here a file has some fill, with nothing in it.
const noFills = new Proxy({}, { get: () => ({}) });
Object.defineProperty(Object.prototype, "Fills", { value: noFills, writable: true, configurable: true });

// How many columns Excel has; a file badly written, but harmless, may say some widths again.
const widthsAllowed = 4 * 16384;

// SheetJS notes how wide each column is as many times as the file says it; an honest one says it once. A side said twice, or
// in capitals, counts by its worst.
const checkWidths = (xml) => {
  let count = 0;
  for (const [tag] of xml.matchAll(/<(?:\w*:)?col\b[^<>]*>/gi)) {
    const sides = { min: [], max: [] };
    for (const [, side, place] of tag.matchAll(/[\s:](min|max)\s*=\s*["']?\s*([+-]?\d+)/gi))
      sides[side.toLowerCase()].push(Number(place));
    if (sides.min.length && sides.max.length)
      count += Math.max(0, Math.max(...sides.max) - Math.min(...sides.min) + 1);
    if (count > widthsAllowed) throw new Error("Too many widths.");
  }
};

// Its zip is opened here, so its files are looked at before SheetJS reads them, and it is not opened twice. sheetStubs: what
// SheetJS sets by itself with cellStyles, when it opens the zip.
const readZip = ({ CFB, parse_zip }, data, options) => {
  const zip = CFB.read(data, { type: "buffer" });
  for (const { content } of zip.FileIndex) if (content) checkWidths(content.toString("latin1"));
  return parse_zip(zip, { ...options, sheetStubs: true });
};

// Suppliers' programs export lists as web pages too. SheetJS reads their table without saying what is hidden in it, so one
// that hides something is not seen; an Excel 2003 XML does say it. The empty rows, as the hidden one Excel leaves at the
// end of its pages, hide nothing.
const hidesSomething = (text) => {
  if (!/^\s*<(?!\?xml)/.test(text) || !/<(?:html|table|head|meta|style|div)/i.test(text)) return false;
  const written = text.replace(/<tr\b[^<>]*>(?:\s|&nbsp;|<\/?t[dh]\b[^<>]*>)*<\/tr>/gi, "");
  return /display\s*:\s*none|visibility\s*:\s*(?:hidden|collapse)|<[^<>]*\shidden(?=[\s=>/])/i.test(written);
};

const bookOf = (library, { data, type, separator }, options) => {
  if (type === "string" && hidesSomething(data)) throw new Error("A web page with something hidden.");
  const isZip = type === "buffer" && data[0] === 0x50;
  return isZip ? readZip(library, data, options) : library.read(data, { ...options, type, FS: separator });
};

globalThis.readSheet = (library, file, limits, add) => {
  const options = {
    dense: true,
    raw: true,
    cellNF: true,
    cellStyles: true,
    cellFormula: false,
    cellHTML: false,
  };
  const book = bookOf(library, file, { ...options, sheetRows: limits.rows + 1 });
  const facts = (book.Workbook && book.Workbook.Sheets) || [];
  // Two tabs may not have the same name; if they do, only one is read, and either being hidden hides it.
  const hidden = new Set(book.SheetNames.filter((_, at) => facts[at] && facts[at].Hidden));
  const readTab = tabReader(cellWriter(library.SSF, limits, file.type === "string"), limits, add);
  return [...new Set(book.SheetNames)]
    .filter((name) => !hidden.has(name))
    .map((name) => {
      add("tabs", 1);
      add("letters", name.length);
      return readTab(name, book.Sheets[name]);
    });
};
