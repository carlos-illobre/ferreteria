// RF-LP-22 ADR-0067 §5: every cell of a file as SheetJS has it, before the list's own rules change any (bookReader.cjs), written as the second
// program does (readSheet.py): by rows, [column, value, format], with the format only of a number.
const rawCell = (cell, column) => {
  if (!cell || cell.v === undefined || cell.v === null) return [];
  if (cell.t === "n") return [[column, cell.v, cell.z || "General"]];
  return [[column, cell.t === "e" ? cell.w : cell.v]];
};

const rawTab = (name, sheet) => {
  const rows = (sheet["!data"] || []).map((cells, at) => [at + 1, (cells || []).flatMap(rawCell)]);
  const merges = (sheet["!merges"] || []).map(({ s, e }) => [s.r + 1, s.c, e.r + 1, e.c]);
  return { name, merges, rows: rows.filter(([, cells]) => cells.length) };
};

globalThis.takeRaw = ({ SheetNames, Sheets }) => {
  globalThis.rawTabs = SheetNames.map((name) => rawTab(name, Sheets[name] || {}));
};
