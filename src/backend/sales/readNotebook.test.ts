// Reading the photo of a notebook page of paper sales against the real server (CU-10, CU-18, RF-VE-05;
// ADR-0034): each line linked to its product and customer, and the page's day.
import { afterEach, describe, expect, it, vi } from "vitest";
import { reader } from "@backend/reading/reader";
import type { NotebookReading } from "@shared/sales/notebookReadingSchema";
import type { PhotoReading } from "@shared/reading/types";
import type { NotebookPage } from "@shared/sales/types";
import { addCustomers, customerIds, ids, testSales } from "./salesFixtures";

afterEach(() => {
  vi.restoreAllMocks();
});

type ReadLine = NotebookReading["lines"][number];

const line = (change: Partial<ReadLine>): ReadLine => ({
  ...{ written: "…", product: null, quantity: null, price: null, paymentMethod: null, customer: null },
  ...change,
});

type Answer = PhotoReading<NotebookPage> & { document: NotebookPage };

const readWith = async (reading: NotebookReading): Promise<NotebookPage> => {
  vi.spyOn(reader, "read").mockResolvedValueOnce({ output: reading, costUsdE6: 1000 });
  const app = await testSales();
  await addCustomers(app);
  return ((await (await app.readPhoto()).json()) as Answer).document;
};

describe("reading a notebook page (POST /api/sales/readNotebook)", () => {
  it("RF-VE-05: a line linked to the product it is clearly about, as the page wrote it", async () => {
    const read = await readWith({
      day: "2026-12-15",
      lines: [
        line({
          ...{ written: "Silicona acetica 2 x 3500 · cta Ruiz", product: "Silicona acetica" },
          ...{ quantity: 2.5, price: 3500, paymentMethod: "account", customer: "Ruiz" },
        }),
      ],
    });
    expect(read).toEqual({
      ...{ head: "15/12", day: "2026-12-15" },
      lines: [
        {
          ...{ written: "Silicona acetica 2 x 3500 · cta Ruiz", productId: ids.silicone },
          ...{ product: "Silicona acética Fixnova A300 280 ml transparente", quantity: "2,5", price: 3500 },
          ...{ paymentMethod: "account", customerId: customerIds.account },
          ...{ match: "likely", options: [], noted: "Silicona acetica" },
        },
      ],
    });
  });

  it.each([
    ["no product is like it", "Pinceleta", "Pinceleta"],
    ["several products are", "Fixnova", "Fixnova"],
    ["nothing was read", null, ""],
  ])("RF-VE-05: %s: the seller picks it", async (_, product, shown) => {
    const read = await readWith({ day: null, lines: [line({ product })] });
    expect(read.lines[0]).toMatchObject({
      productId: null,
      product: shown,
      quantity: "",
      paymentMethod: "cash",
    });
  });

  it.each([
    ["RF-VE-04: a customer not in the list is left to pick", "Pedro"],
    ["RF-VE-04: and a blank one", "  "],
  ])("%s", async (_, customer) => {
    const read = await readWith({ day: null, lines: [line({ customer })] });
    expect(read.lines[0]?.customerId).toBeNull();
  });

  it.each([
    ["RF-VE-05: a day older than the days back is not kept", "2026-12-01"],
    ["RF-VE-05: nor one still to come", "2026-12-20"],
    ["RF-VE-05: nor one not written", null],
  ])("%s", async (_, day) => {
    expect(await readWith({ day, lines: [] })).toMatchObject({ head: "", day: null, lines: [] });
  });

  it("CU-18: a provisional product already linked is not offered", async () => {
    vi.spyOn(reader, "read").mockResolvedValueOnce({
      output: { day: null, lines: [line({ product: "Silicona" })] },
      costUsdE6: 1000,
    });
    const app = await testSales();
    await app.db
      .updateTable("product")
      .set({ linked_product_id: ids.tape })
      .where("id", "=", ids.silicone)
      .execute();
    const read = (await (await app.readPhoto()).json()) as Answer;
    expect([read.document.lines[0]?.productId, read.readingId, read.spend]).toEqual([
      null,
      expect.any(String),
      "ok",
    ]);
  });
});
