// The notebook page read again after a cut (CU-10, RF-VE-05, RF-GE-09, ADR-0034 §9): by «Reintentar» or with another photo of the same
// page, each line finds the one it was before, though it is not read letter by letter the same; what the person corrected or took out
// stays so; in doubt it is shown and said; and a second cut leaves no fewer.
import { describe, expect, it, vi } from "vitest";
import type { NotebookLine } from "@shared/sales/types";
import { createPaper, type Paper } from "./createPaper";
import { addLine, confirmProduct, removeLine, removeSale, setLine } from "./paperActions";
import { again, brush, cable, idsAt, idsOf, products, reads, sandpaper } from "./paperTestReading";
import { resetEachTest } from "./salesTestStore";

vi.mock("./mocks/api", { spy: true });
resetEachTest();

const cutWith = async (...lines: NotebookLine[]): Promise<Paper> => {
  const paper = createPaper("2026-12-09");
  const reading = reads(paper);
  reading.see(...lines);
  await reading.breaks();
  return paper;
};
const marked = (paper: Paper): string[] =>
  paper.sales.value
    .filter(({ mayRepeat }) => mayRepeat)
    .map(({ lines: [line] }) => String(line?.page?.written));
const lineOf = (written: string, quantity: string, price: number | null): NotebookLine => ({
  ...{ ...sandpaper, written, product: written, noted: written },
  ...{ quantity, price },
});
const written = (paper: Paper): string[] =>
  paper.sales.value.map(({ lines: [line] }) => String(line?.page?.written));

const nails = lineOf("Clavos punta 2 x 900", "2", 900);
const screws = lineOf("Tornillos 8x50 10 x 120", "10", 120);
const glue = lineOf("Cola vinílica 1 x 3.500", "1", 3500);

describe("the same line, read a bit different (RF-GE-09)", () => {
  it.each([
    ["a letter", nails, { ...nails, written: "Clabos punta 2 x 900" }],
    ["dots, case and accents", glue, { ...glue, written: "COLA VINILICA 1 x 3500" }],
  ])("RF-GE-09: %s: the one corrected stays, once", async (_, before, now) => {
    const paper = await cutWith(before, cable);
    setLine(paper, idsAt(paper, 0), { quantity: "7" });
    await again(paper).ends({ lines: [now, cable] });
    expect(written(paper)).toEqual([before.written, cable.written]);
    expect([paper.sales.value[0]?.lines[0]?.quantity, marked(paper)]).toEqual(["7", []]);
  });

  it("RF-GE-09: one taken out does not come back; its twin on the page does", async () => {
    const paper = await cutWith(nails, cable, nails);
    removeSale(paper, idsOf(paper)[0] ?? 0);
    const reading = again(paper);
    reading.see(nails);
    expect(written(paper)).toEqual([cable.written, nails.written]);
    await reading.ends({ lines: [nails, cable, nails, glue] });
    expect(written(paper)).toEqual([cable.written, nails.written, glue.written]);
    expect(marked(paper)).toEqual([]);
  });

  it("RF-GE-09: its product changed for another by hand is a correction too", async () => {
    const paper = await cutWith(nails);
    const [saleId, lineId] = idsAt(paper, 0);
    addLine(paper, saleId);
    removeLine(paper, [saleId, lineId]);
    setLine(paper, idsAt(paper, 0), { product: "Llave" });
    await again(paper).ends({ lines: [nails] });
    expect(products(paper)).toEqual(["Llave"]);
  });

  it.each([
    ["another measure", { ...screws, written: "Tornillos 8x40 10 x 120" }, 0],
    ["a price read another way", { ...screws, written: "Tornillos 8x50 10 x 720", price: 720 }, 1],
    ["nothing alike, in its place", glue, 0],
    ["the same amounts, a place away", lineOf("Tarugos 10 de 120", "10", 120), 1],
    ["the same text, far", screws, 4],
  ])("RF-GE-09: in doubt (%s) both are there, and it is said", async (_, now, place) => {
    const paper = await cutWith(screws);
    setLine(paper, idsAt(paper, 0), { quantity: "7" });
    const others = [cable, brush, sandpaper, nails].slice(0, place);
    await again(paper).ends({ lines: [...others, now] });
    expect(written(paper).sort()).toEqual([...others, screws, now].map((line) => line.written).sort());
    expect(marked(paper)).toContain(now.written);
  });

  it("RF-GE-09: 2,5 mm is not 25 mm: the one corrected stays once, and the other is there", async () => {
    const [thin, thick] = [lineOf("Cable 2,5 mm 1 x 900", "1", 900), lineOf("Cable 25 mm 1 x 900", "1", 900)];
    const paper = await cutWith(thin);
    setLine(paper, idsAt(paper, 0), { quantity: "7" });
    await again(paper).ends({ lines: [thick, thin] });
    expect(written(paper).sort()).toEqual([thin.written, thick.written].sort());
  });

  it("RF-GE-09: a word of little letters is another thing: «T 10», «L 10»", async () => {
    const paper = await cutWith(lineOf("Llave T 10 1 x 800", "1", 800));
    removeSale(paper, idsOf(paper)[0] ?? 0);
    await again(paper).ends({ lines: [lineOf("Llave L 10 1 x 800", "1", 800)] });
    expect(marked(paper)).toEqual(["Llave L 10 1 x 800"]);
  });

  it("RF-GE-09: in doubt, it is said again each time it is read, while the other one is there", async () => {
    const paper = await cutWith(screws);
    setLine(paper, idsAt(paper, 0), { quantity: "7" });
    const other = { ...screws, written: "Tornillos 8x40 10 x 120" };
    const reading = again(paper);
    reading.see(other);
    await reading.breaks();
    expect(marked(paper)).toEqual([other.written]);
    await again(paper).ends({ lines: [other] });
    expect([written(paper).length, marked(paper)]).toEqual([2, [other.written]]);
  });

  it("RF-GE-09: one the first try skipped is new, and the page's order is kept", async () => {
    const paper = await cutWith(nails, glue);
    confirmProduct(paper, idsAt(paper, 1));
    const reading = again(paper);
    reading.see(nails, cable, glue);
    await reading.ends({ lines: [nails, cable, glue] });
    expect(written(paper)).toEqual([nails.written, cable.written, glue.written]);
    expect(marked(paper)).toEqual([]);
  });
});

describe("cut again (RF-GE-09)", () => {
  it("RF-GE-09: cut before the first one was, nothing read is lost", async () => {
    const paper = await cutWith(nails, glue, cable);
    const reading = again(paper);
    reading.see(nails);
    expect(written(paper)).toHaveLength(3);
    await reading.breaks();
    expect([paper.photo.value, written(paper)]).toEqual([
      "cut",
      [nails, glue, cable].map((one) => one.written),
    ]);
    await again(paper).ends({ lines: [nails, glue, cable, screws] });
    expect(written(paper)).toEqual([nails, glue, cable, screws].map((one) => one.written));
  });

  it("RF-GE-09: one it read other way is next to the one before, said that it may be the same", async () => {
    const paper = await cutWith(screws, cable);
    const reading = again(paper);
    reading.see({ ...screws, written: "Tornillos 8x40 10 x 120" });
    expect(marked(paper)).toEqual([]);
    await reading.breaks();
    expect(written(paper)).toEqual([screws.written, cable.written, "Tornillos 8x40 10 x 120"]);
    expect(marked(paper)).toEqual(["Tornillos 8x40 10 x 120"]);
  });
});
