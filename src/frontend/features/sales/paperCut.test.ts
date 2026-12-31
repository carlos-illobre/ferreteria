// The notebook page cut halfway (CU-10, RF-GE-09, ADR-0034 §9): what was read stays, and read again it gives way without losing what
// the person did.
import { describe, expect, it, vi } from "vitest";
import type { NotebookLine } from "@shared/sales/types";
import { createPaper, type Paper } from "./createPaper";
import { confirmProduct, removeSale } from "./paperActions";
import {
  again,
  brush,
  cable,
  idsAt,
  idsOf,
  names,
  products,
  reads,
  sandpaper,
  withTyped,
} from "./paperTestReading";
import { resetEachTest } from "./salesTestStore";

vi.mock("./mocks/api", { spy: true });
resetEachTest();

describe("cut halfway (RF-GE-09)", () => {
  const cutWith = async (paper: Paper, ...lines: NotebookLine[]): Promise<void> => {
    const reading = reads(paper);
    reading.see(...lines);
    await reading.breaks();
  };

  it("RF-GE-09: what was read stays; read again it gives way, and what the person typed or had does not", async () => {
    const paper = withTyped();
    await cutWith(paper, brush, cable);
    expect([paper.photo.value, products(paper)]).toEqual(["cut", ["Llave", ...names.slice(0, 2)]]);
    // The person checks the second one and goes on with their own.
    confirmProduct(paper, idsAt(paper, 2));
    const worked = idsOf(paper)[2];
    const reading = again(paper);
    expect(products(paper)).toHaveLength(3);
    reading.see(brush);
    reading.see(cable, sandpaper);
    expect(products(paper).sort()).toEqual(["Llave", ...names].sort());
    await reading.ends();
    expect(products(paper).sort()).toEqual(["Llave", ...names].sort());
    expect(paper.sales.value.find(({ id }) => id === worked)?.lines[0]?.isPicked).toBe(true);
    expect(paper.photo.value).toBe("read");
  });

  it("RF-GE-09: the retry fails before reading anything: what the first one read is still there", async () => {
    const paper = createPaper("2026-12-09");
    await cutWith(paper, brush);
    await again(paper).breaks();
    expect([paper.photo.value, products(paper)]).toEqual(["cut", [brush.product]]);
  });

  it("RF-GE-09: once the person took out all that was read, it is a failure like any other", async () => {
    const paper = createPaper("2026-12-09");
    await cutWith(paper, brush);
    removeSale(paper, idsOf(paper)[0] ?? 0);
    await again(paper).breaks();
    expect([paper.photo.value, products(paper)]).toEqual(["failed", [""]]);
  });

  it("RF-GE-09: a line the person emptied is theirs too, and does not hide any of the page", async () => {
    const paper = createPaper("2026-12-09");
    await cutWith(paper, brush);
    paper.sales.value = paper.sales.value.map((sale) => ({
      ...sale,
      lines: sale.lines.map((line) => ({ ...line, page: null })),
    }));
    await again(paper).ends({ lines: [brush] });
    expect(products(paper)).toEqual([brush.product, brush.product]);
  });
});
