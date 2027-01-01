// The notebook page seen while it is read (CU-10, RF-VE-05, RF-GE-07, RF-GE-09, ADR-0034 §9): each sale on the sheet as it comes, and
// a sheet closed meanwhile.
import { describe, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import * as api from "./api";
import { createPaper } from "./createPaper";
import { leavePaper } from "./paperReading";
import { stageSaid, stageText } from "./paperStage";
import { brush, cable, idsOf, names, products, reads, sandpaper, withTyped } from "./paperTestReading";
import { resetEachTest } from "./salesTestStore";

vi.mock("./mocks/api", { spy: true });
resetEachTest();

describe("while it is read", () => {
  it("RF-VE-05: with nothing noted, only the sales of the page, each when it comes", async () => {
    const paper = createPaper("2026-12-09");
    const reading = reads(paper);
    expect([paper.photo.value, products(paper), stageText(paper.stage.value)]).toEqual([
      ...["reading", [], "Subiendo la foto"],
    ]);
    reading.tell({ stage: "sending", sent: 50, total: 200 });
    expect(paper.stage.value).toEqual({ kind: "sending", percent: 25 });
    reading.tell({ stage: "received" });
    expect(stageText(paper.stage.value)).toBe("Mirando la hoja…");
    reading.see(brush, cable);
    expect([stageText(paper.stage.value), products(paper)]).toEqual(["Leyendo… 2 ventas", names.slice(0, 2)]);
    const seen = idsOf(paper);
    await reading.ends();
    expect([paper.photo.value, products(paper), paper.date.value]).toEqual(["read", names, "2026-12-10"]);
    // The same boxes: nothing is drawn again under the person's eyes.
    expect(idsOf(paper).slice(0, 2)).toEqual(seen);
    expect(paper.sales.value[1]?.invoiceType).toBe("A");
  });

  it("RF-VE-05: what was there stays over them; the final page is the one that counts", async () => {
    const paper = withTyped();
    const reading = reads(paper);
    reading.see(brush, cable, sandpaper);
    await reading.ends({ lines: [{ ...brush, quantity: "7" }, cable] });
    expect(products(paper)).toEqual(["Llave", ...names.slice(0, 2)]);
    expect(paper.sales.value[1]?.lines[0]?.quantity).toBe("7");
  });

  it("RF-VE-05: a day the person changed meanwhile is theirs; a page without sales leaves one to fill in", async () => {
    const paper = createPaper("2026-12-09");
    const reading = reads(paper);
    paper.date.value = "2026-12-08";
    await reading.ends({ lines: [] });
    expect([paper.date.value, products(paper)]).toEqual(["2026-12-08", [""]]);
  });

  it("RF-VE-05: a second page goes under the first one, which is of the sheet already", async () => {
    const paper = createPaper("2026-12-09");
    await reads(paper).ends({ lines: [brush] });
    const reading = reads(paper);
    reading.see(cable);
    expect(paper.seen.value).toHaveLength(1);
    await reading.ends({ lines: [cable] });
    expect(products(paper)).toEqual(names.slice(0, 2));
  });

  it("RNF-08: said out loud one of every five, not each", () => {
    const said = [1, 4, 5, 9, 12].map((count) => stageSaid({ kind: "reading", count }));
    expect(said).toEqual(["Van 1 venta", "Van 1 venta", "Van 5 ventas", "Van 5 ventas", "Van 10 ventas"]);
    expect(stageSaid({ kind: "looking" })).toBe("Mirando la hoja…");
  });
});

describe("the window closed meanwhile (RF-GE-07)", () => {
  it("RF-GE-07: its reading is discarded when it comes, and nothing changes", async () => {
    const paper = createPaper("2026-12-09");
    const reading = reads(paper);
    leavePaper(paper);
    vi.mocked(api.discardReading).mockRejectedValueOnce(httpFailure("offline"));
    reading.see(brush);
    await reading.ends();
    expect(vi.mocked(api.discardReading).mock.calls).toEqual([["r1"]]);
    expect([products(paper), paper.reading.value]).toEqual([[], null]);
  });

  it("RF-GE-07: with no reading to discard, nothing is asked", async () => {
    const paper = createPaper("2026-12-09");
    const broken = reads(paper);
    leavePaper(paper);
    await broken.breaks();
    expect(api.discardReading).not.toHaveBeenCalled();
  });
});
