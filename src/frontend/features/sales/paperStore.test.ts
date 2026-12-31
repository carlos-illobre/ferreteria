// The paper sales of Ventas del día y caja (CU-10, RF-VE-05, CU-18; ADR-0046 «Stores del frontend»): the sheet,
// what each sale lacks, and the notebook page's photo read.
import { describe, expect, it, vi } from "vitest";
import { besideButton } from "@modules/ui-kit/client/ui/FormCheck/formProblems";
import { httpFailure } from "@lib/http/httpFailure";
import { customers } from "@domain/mocks/customers";
import { notebookPage } from "./mocks/notebookPage";
import * as api from "./api";
import { createPaper, type Paper, readSale } from "./createPaper";
import { addLine, addSale, removeLine, removeSale, setCustomer, setLine, setSale } from "./paperActions";
import { paperCheck } from "./paperCheck";
import { discardPaperReading, readPhoto } from "./paperReading";
import { parseAmount } from "./parseAmount";
import { resetEachTest } from "./salesTestStore";

vi.mock("./mocks/api", { spy: true });
resetEachTest();

const photo = new Blob(["page"], { type: "image/webp" });
const firstIds = (paper: Paper): [number, number] => {
  const sale = paper.sales.value[0] as Paper["sales"]["value"][number];
  return [sale.id, (sale.lines[0] as (typeof sale.lines)[number]).id];
};
// A sale typed by hand: a product picked, 2 at 1.500.
const typed = (paper: Paper): void =>
  setLine(paper, firstIds(paper), { productId: "p3", product: "Llave", quantity: "2", price: "1.500" });
const read = async (readingId: string | null = "r1"): Promise<Paper> => {
  const paper = createPaper("2026-12-09");
  vi.mocked(api.readNotebookPage).mockResolvedValueOnce({ ...notebookPage, readingId });
  await readPhoto(paper, customers, photo);
  return paper;
};

describe("the sheet (RF-VE-05)", () => {
  it("RF-VE-05: sales and lines are added and taken out; without sales, one empty stays", () => {
    const paper = createPaper("2026-12-10");
    const [saleId, lineId] = firstIds(paper);
    addLine(paper, saleId);
    setLine(paper, [saleId, lineId], { product: "Llave" });
    expect(paper.sales.value[0]?.lines.map(({ product }) => product)).toEqual(["Llave", ""]);
    removeLine(paper, [saleId, lineId]);
    addSale(paper);
    setSale(paper, saleId, { paymentMethod: "mp" });
    expect(paper.sales.value.map(({ lines, paymentMethod }) => [lines.length, paymentMethod])).toEqual([
      [1, "mp"],
      [1, "cash"],
    ]);
    removeSale(paper, saleId);
    removeSale(paper, paper.sales.value[0]?.id ?? 0);
    expect(paper.sales.value).toHaveLength(1);
  });

  it("RF-VE-04: the customer brings its invoice type; none, B", () => {
    const paper = createPaper("2026-12-10");
    const [saleId] = firstIds(paper);
    setCustomer(paper, saleId, {
      id: "la",
      name: "Los Álamos",
      invoiceType: "A",
      canUseAccount: false,
      debt: null,
    });
    expect(paper.sales.value[0]?.invoiceType).toBe("A");
    setCustomer(paper, saleId, null);
    expect(paper.sales.value[0]).toMatchObject({ customerId: null, invoiceType: "B" });
  });

  it("RF-GE-14: with nothing written, or no sale left, it says so", () => {
    const { sales } = createPaper("2026-12-10");
    const said = "Escribí al menos una venta.";
    for (const some of [sales.value, []]) expect(besideButton(paperCheck(some, customers).stops)).toBe(said);
  });

  it("RF-VE-05 RF-VE-06: what each sale lacks; once nothing is missing, it can be saved", () => {
    const paper = createPaper("2026-12-10");
    setLine(paper, firstIds(paper), { product: "Lla" });
    const missing = paperCheck(paper.sales.value, customers);
    expect([...missing.problems.values()]).toEqual([
      ["elegí el producto de la lista", "falta la cantidad", "falta el precio"],
    ]);
    expect(besideButton(missing.stops)).toBe("Venta 1: elegí el producto de la lista.");
    typed(paper);
    expect(paperCheck(paper.sales.value, customers)).toMatchObject({ count: 1, total: 3000, stops: [] });
  });
});

describe("the notebook page's photo (RF-VE-05, CU-18)", () => {
  it("RF-VE-05: the sales read take the empty one's place, marked; the page's day becomes the sheet's", async () => {
    const paper = await read();
    expect(paper.sales.value.map(({ isRead, invoiceType }) => [isRead, invoiceType])).toEqual([
      [true, "B"],
      [true, "A"],
      [true, "B"],
    ]);
    expect(paper.sales.value[2]?.lines[0]).toMatchObject({ price: "", isUnread: true, product: "Lija 120" });
    expect([paper.date.value, paper.photo.value, paper.page.value?.head]).toEqual([
      "2026-12-10",
      "read",
      notebookPage.head,
    ]);
  });

  it.each([
    [12.5, "12,50"],
    [1234.5, "1.234,50"],
    [1500, "1.500"],
    [-500, ""],
    [0, ""],
    [null, ""],
  ])("RF-VE-05: a price of %s is kept to the cent: «%s», and marked if it is none", (price, shown) => {
    const [first] = notebookPage.lines;
    const [line] = readSale({ ...first, price } as (typeof notebookPage.lines)[number], "B").lines;
    expect(line).toMatchObject({ price: shown, isUnread: shown === "" });
    expect(parseAmount(shown)).toBe(shown ? price : 0);
  });

  it("RF-VE-05: a page without its day keeps the sheet's", async () => {
    const paper = createPaper("2026-12-09");
    vi.mocked(api.readNotebookPage).mockResolvedValueOnce({ ...notebookPage, day: null, readingId: null });
    await readPhoto(paper, customers, photo);
    expect(paper.date.value).toBe("2026-12-09");
  });

  it("RF-GE-09: not read, the sheet stays and «Reintentar» reads the same photo", async () => {
    const paper = createPaper("2026-12-09");
    vi.mocked(api.readNotebookPage).mockRejectedValueOnce(httpFailure("offline"));
    await readPhoto(paper, customers, photo);
    expect([paper.photo.value, paper.sales.value]).toEqual([
      "failed",
      [expect.objectContaining({ isRead: false })],
    ]);
    vi.mocked(api.readNotebookPage).mockResolvedValueOnce({ ...notebookPage, readingId: null });
    await readPhoto(paper, customers);
    expect(api.readNotebookPage).toHaveBeenLastCalledWith(photo, expect.any(Function));
    expect(paper.photo.value).toBe("read");
  });

  it("RF-GE-07: left without saving, or read again, the reading is discarded", async () => {
    const paper = await read("r1");
    vi.mocked(api.readNotebookPage).mockResolvedValueOnce({ ...notebookPage, readingId: "r2" });
    await readPhoto(paper, customers, photo);
    vi.mocked(api.discardReading).mockRejectedValueOnce(httpFailure("offline"));
    discardPaperReading(paper);
    discardPaperReading(paper);
    expect(vi.mocked(api.discardReading).mock.calls).toEqual([["r1"], ["r2"]]);
  });
});
