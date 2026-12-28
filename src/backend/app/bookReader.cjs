// ADR-0025 §1, RNF-30: a supplier's file as plain cells, for the parsers. It runs in the process apart (sheetApart); the
// `add` it gets counts what is answered against the limits, and stops.
globalThis.readSheet = ({ read, utils }, { data, type }, limits, add) => {
  const book = read(data, { type, sheetRows: limits.rows + 1 });
  return book.SheetNames.map((name) => {
    add("tabs", 1);
    add("letters", name.length);
    const rows = utils.sheet_to_json(book.Sheets[name], { header: 1, raw: true, defval: null });
    add("rows", rows.length);
    for (const row of rows) {
      add("cells", row.length);
      for (const cell of row) if (typeof cell === "string") add("letters", cell.length);
    }
    return { name, rows };
  });
};
