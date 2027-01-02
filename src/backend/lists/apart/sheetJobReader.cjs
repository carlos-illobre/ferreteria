// RNF-30 ADR-0067 §8: in the process apart: the file as cells (bookReader.cjs), as it is seen (viewReader.cjs), and what the recipes make
// of both (sheetJob.ts), so the server itself never does that work. readBookSheet and openView come from readApart.
/* global readBookSheet, openView, process */
// What takeRaw (rawCells.cjs) leaves in rawTabs is of the same opening the recipes read.
globalThis.readSheet = (library, file, limits, add, { more, newAdd }) => {
  const book = readBookSheet(library, file, limits, add);
  process.getBuiltinModule("node:vm").runInThisContext(more.code);
  if (more.task === "sample") return globalThis.apart.writerSample(book, more.input);
  let tabs = null;
  try {
    tabs = openView()(library, file, limits, newAdd());
  } catch {
    // What can not be shown can not be checked: the list waits.
  }
  return globalThis.apart.sheetJob({ ...more.input, book, tabs, raw: globalThis.rawTabs });
};
