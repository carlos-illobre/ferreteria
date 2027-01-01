// Another photo after a cut (CU-10, RF-VE-05, ADR-0034 §9): of the same page it replaces what was read; of another one, or after
// «Dejar lo leído», it adds.
import { describe, expect, it, vi } from "vitest";
import type { NotebookLine } from "@shared/sales/types";
import { createPaper, type Paper } from "./createPaper";
import { removeSale } from "./paperActions";
import { keepRead } from "./paperReading";
import { again, brush, cable, idsOf, names, products, reads, sandpaper } from "./paperTestReading";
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
const otherPhoto = (): Blob => new Blob(["the page again"], { type: "image/webp" });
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

describe("another photo of a page cut (RF-VE-05)", () => {
  it("RF-VE-05: with the notice there, it replaces what was read", async () => {
    const paper = await cutWith(brush, cable);
    const boxes = idsOf(paper);
    const reading = reads(paper, otherPhoto());
    reading.see(brush, cable, sandpaper);
    await reading.ends();
    expect([products(paper), paper.photo.value, marked(paper)]).toEqual([names, "read", []]);
    expect(idsOf(paper).slice(0, 2)).toEqual(boxes);
  });

  it("RF-VE-05: one that has none of those sales is of another page: it adds, and nothing read before goes", async () => {
    const paper = await cutWith(brush, cable);
    const before = [...paper.sales.value];
    const reading = reads(paper, otherPhoto());
    reading.see(nails, glue, screws);
    await reading.ends({ lines: [nails, glue, screws] });
    expect(paper.sales.value.slice(0, 2)).toEqual(before);
    expect(written(paper)).toEqual([brush, cable, nails, glue, screws].map((one) => one.written));
    expect(marked(paper)).toEqual([]);
  });

  it("RF-VE-05: another page with one sale alike: both stay, and it is said", async () => {
    const paper = await cutWith(brush, cable, sandpaper, nails);
    const reading = reads(paper, otherPhoto());
    reading.see(brush, glue, screws);
    await reading.ends({ lines: [brush, glue, screws] });
    expect(written(paper)).toEqual(
      [brush, cable, sandpaper, nails, brush, glue, screws].map((one) => one.written),
    );
    expect(marked(paper)).toEqual([brush.written]);
  });

  it("RF-VE-05: another page cut too, and read again: the first one's sales are not touched", async () => {
    const paper = await cutWith(brush, cable);
    const reading = reads(paper, otherPhoto());
    reading.see(nails, glue);
    await reading.breaks();
    await again(paper).ends({ lines: [nails, glue, screws] });
    expect(written(paper)).toEqual([brush, cable, nails, glue, screws].map((one) => one.written));
  });

  it("RF-VE-05: another page cut before its first sale, or with one alike, and read again: nothing of the first goes", async () => {
    for (const first of [[], [brush]]) {
      const paper = await cutWith(brush, cable, sandpaper);
      const reading = reads(paper, otherPhoto());
      reading.see(...first);
      await reading.breaks();
      await again(paper).ends({ lines: [...first, nails, glue] });
      const all = [brush, cable, sandpaper, ...first, nails, glue];
      expect(written(paper)).toEqual(all.map((one) => one.written));
      expect(marked(paper)).toEqual(first.map((one) => one.written));
    }
  });

  it("RF-VE-05: a photo with no sales on it takes nothing out", async () => {
    const paper = await cutWith(brush, cable);
    await reads(paper, otherPhoto()).ends({ lines: [] });
    expect(written(paper)).toEqual([brush.written, cable.written]);
  });

  it("RF-VE-05: the same page whose first sale was read badly, cut, and read again: each one once", async () => {
    const paper = await cutWith(brush, cable, nails);
    const reading = reads(paper, otherPhoto());
    reading.see(screws);
    await reading.breaks();
    await again(paper).ends({ lines: [brush, cable, nails] });
    expect(written(paper)).toEqual([brush, cable, nails].map((one) => one.written));
  });

  it("RF-VE-05: «Dejar lo leído» closes the notice, and the next photo adds", async () => {
    const paper = await cutWith(brush, cable);
    keepRead(paper);
    expect([paper.photo.value, paper.page.value?.lines]).toEqual(["read", [brush, cable]]);
    await reads(paper, otherPhoto()).ends({ lines: [cable, sandpaper] });
    expect(products(paper)).toEqual([names[0], names[1], names[1], names[2]]);
  });

  it("RF-VE-05: «Dejar lo leído» with all of it taken out leaves no notice", async () => {
    const paper = await cutWith(brush);
    removeSale(paper, idsOf(paper)[0] ?? 0);
    keepRead(paper);
    expect(paper.photo.value).toBe("none");
  });
});
