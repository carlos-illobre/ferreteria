// ADR-0025 §1, RNF-30: a supplier's file as plain cells, for the parsers. It runs in the process apart (sheetApart); the
// `add` it gets counts what is answered against the limits, and stops. A row ends at its last written cell: a sheet may
// say it is far wider, for one cell with a color, and those empty ones are not read.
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

globalThis.readSheet = (library, { data, type }, limits, add) => {
  const book = library.read(data, { type, dense: true, sheetRows: limits.rows + 1 });
  const readRow = rowReader(library, add);
  return book.SheetNames.map((name) => {
    add("tabs", 1);
    add("letters", name.length);
    const sheet = book.Sheets[name];
    if (!sheet || !sheet["!ref"]) return { name, rows: [] };
    const { s, e } = library.utils.decode_range(sheet["!ref"]);
    const length = e.r - s.r + 1;
    add("rows", length);
    return { name, rows: Array.from({ length }, (_, at) => readRow(sheet, s.c, s.r + at)) };
  });
};
