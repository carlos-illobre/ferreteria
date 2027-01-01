// The products of the lines read from the notebook page (CU-10, RF-VE-16, RF-VE-17; ADR-0046 «Stores del frontend»): the ones
// offered to pick from, how each was chosen, and what saving tells the server to remember.
import { describe, expect, it, vi } from "vitest";
import { customers } from "@domain/mocks/customers";
import { notebookPage } from "./mocks/notebookPage";
import * as api from "./api";
import { createPaper, type Paper, type PaperLine } from "./createPaper";
import { offeredProducts } from "./offeredProducts";
import { addLine, confirmProduct, pickProduct, typeProduct } from "./paperActions";
import { readPhoto } from "./paperReading";
import { paperToSave } from "./paperToSave";
import { resetEachTest } from "./salesTestStore";

vi.mock("./mocks/api", { spy: true });
resetEachTest();

const read = async (): Promise<Paper> => {
  const paper = createPaper("2026-12-09");
  vi.mocked(api.readNotebookPage).mockResolvedValueOnce({ ...notebookPage, readingId: "r1" });
  await readPhoto(paper, customers, new Blob(["page"]));
  return paper;
};
// The first line of the sale in that place of the page: 0 likely, 1 remembered, 2 with options.
const lineAt = (paper: Paper, at: number): PaperLine => paper.sales.value[at]?.lines[0] as PaperLine;
const idsAt = (paper: Paper, at: number): [number, number] => [
  paper.sales.value[at]?.id as number,
  lineAt(paper, at).id,
];
const offered = (paper: Paper): string[] => offeredProducts(lineAt(paper, 2)).map(({ id }) => id);
const notedAt = (paper: Paper, at: number) => paperToSave(paper).sales[at]?.lines[0]?.noted;
const isCorrected = (paper: Paper): boolean | undefined => paperToSave(paper).reading?.isCorrected;

const [, , sandpaper] = notebookPage.lines;
const [water] = sandpaper?.options ?? [];

describe("the products offered (RF-VE-16)", () => {
  it("RF-VE-16: until one is picked or another is searched; again with the box emptied", async () => {
    const paper = await read();
    const all = ["lija", "esmeril", "lija-madera"];
    expect(offered(paper)).toEqual(all);
    typeProduct(paper, idsAt(paper, 2), "Lija 12");
    expect(offered(paper)).toEqual([]);
    typeProduct(paper, idsAt(paper, 2), "");
    expect(offered(paper)).toEqual(all);
    pickProduct(paper, idsAt(paper, 2), water as NonNullable<typeof water>);
    expect(offered(paper)).toEqual([]);
    expect(lineAt(paper, 2)).toMatchObject({ productId: "lija", product: "Lija al agua N° 120" });
  });

  it("RF-VE-05: a line typed by hand has none, nor anything to remember", () => {
    const paper = createPaper("2026-12-09");
    addLine(paper, idsAt(paper, 0)[0]);
    expect(offeredProducts(lineAt(paper, 0))).toEqual([]);
    pickProduct(paper, idsAt(paper, 0), { id: "p3", name: "Llave" });
    expect(notedAt(paper, 0)).toBeNull();
  });
});

describe("what is remembered (RF-VE-17)", () => {
  it("RF-VE-17: only what a person picked or confirmed says so; nobody touched the others", async () => {
    const paper = await read();
    pickProduct(paper, idsAt(paper, 2), water as NonNullable<typeof water>);
    expect([0, 1, 2].map((at) => notedAt(paper, at))).toEqual([
      { text: 'Pinceleta 2" Atlas', isPicked: false },
      { text: "Cable 2,5 celeste", isPicked: false },
      { text: "Lija 120", isPicked: true },
    ]);
    confirmProduct(paper, idsAt(paper, 0));
    expect(notedAt(paper, 0)?.isPicked).toBe(true);
    expect(lineAt(paper, 0).match).toBeNull();
  });

  it("RF-VE-17: typed over, it is no longer the one chosen", async () => {
    const paper = await read();
    confirmProduct(paper, idsAt(paper, 1));
    typeProduct(paper, idsAt(paper, 1), "Cable");
    expect(lineAt(paper, 1)).toMatchObject({ productId: null, match: null, isPicked: false });
  });
});

describe("whether what was read was corrected (RF-GE-07, ADR-0024)", () => {
  it("RF-VE-16: picking one of the offered, or confirming, corrects nothing; another product does", async () => {
    const paper = await read();
    pickProduct(paper, idsAt(paper, 2), water as NonNullable<typeof water>);
    confirmProduct(paper, idsAt(paper, 0));
    expect(isCorrected(paper)).toBe(false);
    pickProduct(paper, idsAt(paper, 2), { id: "p5", name: "Disco" });
    expect(isCorrected(paper)).toBe(true);
  });

  it("RF-VE-05: a product the page did not say, added to one of its sales, does", async () => {
    const paper = await read();
    addLine(paper, idsAt(paper, 0)[0]);
    expect(isCorrected(paper)).toBe(true);
  });
});
