// Saving the paper sales of Ventas del día y caja (CU-10, RF-VE-05, RF-GE-07; ADR-0046 «Stores del frontend»):
// what is sent, once «Deshacer» goes by, and what fails to send (RF-GE-05).
import { describe, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { notebookPage } from "./mocks/notebookPage";
import * as api from "./api";
import { createPaper, type Paper } from "./createPaper";
import { addSale, removeSale, setLine } from "./paperActions";
import { readPhoto } from "./paperReading";
import { paperToSave } from "./paperToSave";
import { customers } from "@domain/mocks/customers";
import { failures, loaded, resetEachTest, sent } from "./salesTestStore";

vi.mock("./mocks/api", { spy: true });
resetEachTest();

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
  await readPhoto(paper, customers, new Blob(["page"], { type: "image/webp" }));
  return paper;
};

describe("saving them (RF-VE-05)", () => {
  it("RF-VE-05: only the sales with a product, with their picked products, quantities and prices", async () => {
    const paper = createPaper("2026-12-10");
    typed(paper);
    addSale(paper);
    expect(paperToSave(paper)).toEqual({
      day: "2026-12-10",
      sales: [
        {
          lines: [{ productId: "p3", quantity: 2, price: 1500, noted: null, unit: null }],
          ...{ paymentMethod: "cash", invoiceType: "B", customerId: null },
        },
      ],
      reading: null,
    });
  });

  it("RF-GE-07: with the reading it came from, saying whether what was read was corrected", async () => {
    const paper = await read();
    expect(paperToSave(paper).reading).toEqual({ readingId: "r1", isCorrected: false });
    removeSale(paper, firstIds(paper)[0]);
    expect(paperToSave(paper).reading).toEqual({ readingId: "r1", isCorrected: true });
  });

  it("RF-VE-05: sent 5 s later; the day shown is loaded again when it is theirs", async () => {
    const store = await loaded();
    const paper = createPaper("2026-12-11");
    typed(paper);
    store.savePaper(paperToSave(paper));
    expect(lastToast()?.text).toBe("Se guardó la venta del 11/12 · quedan marcadas «En papel»");
    await sent();
    expect(api.savePaperSales).toHaveBeenCalledOnce();
    expect(api.getSalesDay).toHaveBeenCalledWith("2026-12-11");
  });

  it("RNF-08: «Deshacer» sends nothing", async () => {
    const store = await loaded();
    const paper = createPaper("2026-12-10");
    typed(paper);
    store.savePaper(paperToSave(paper));
    lastToast()?.onUndo?.();
    await sent();
    expect(api.savePaperSales).not.toHaveBeenCalled();
  });

  it("RF-VE-05: several of another day; that day is not loaded", async () => {
    const store = await loaded();
    store.savePaper({ ...paperToSave(await read(null)), day: "2026-12-10" });
    expect(lastToast()?.text).toBe("Se guardaron las 3 ventas del 10/12 · quedan marcadas «En papel»");
    await sent();
    expect(api.getSalesDay).not.toHaveBeenCalled();
  });

  it.each(failures)("RF-GE-05: not sent (%s), «Reintentar» sends them", async (kind) => {
    const store = await loaded();
    const paper = createPaper("2026-12-10");
    typed(paper);
    vi.mocked(api.savePaperSales).mockRejectedValueOnce(httpFailure(kind));
    store.savePaper(paperToSave(paper));
    await sent();
    expect(lastToast()?.text).toBe("No se pudo guardar la venta en papel");
    await lastToast()?.failure?.onRetry();
    expect(api.savePaperSales).toHaveBeenCalledTimes(2);
  });
});
