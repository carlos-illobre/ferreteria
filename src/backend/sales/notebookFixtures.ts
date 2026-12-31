// Tests only (ADR-0046): a notebook page read with these products on its lines, and a paper sale saved with what was picked for a text.
import type { Selectable } from "kysely";
import { vi } from "vitest";
import type { Database } from "@backend/db/schema";
import { reader } from "@backend/reading/reader";
import type { NotebookLine, PaperSales } from "@shared/sales/types";
import type { SalesApp } from "./salesFixtures";

interface Said {
  product: string;
  price?: number | null;
  customer?: string | null;
}

export const read = async (app: SalesApp, ...said: Said[]): Promise<NotebookLine[]> => {
  const lines = said.map(({ product, price = null, customer = null }) => ({
    ...{ written: product, product, quantity: 1, price, paymentMethod: null, customer },
  }));
  vi.spyOn(reader, "read").mockResolvedValueOnce({ output: { day: null, lines }, costUsdE6: 0 });
  const answer = (await (await app.readPhoto()).json()) as { document: { lines: NotebookLine[] } };
  return answer.document.lines;
};
export const readOne = async (app: SalesApp, said: Said): Promise<NotebookLine> =>
  (await read(app, said))[0] as NotebookLine;

type Noted = NonNullable<PaperSales["sales"][number]["lines"][number]["noted"]>;

export const save = (app: SalesApp, productId: string, noted: Noted | null): Promise<Response> =>
  app.post("paper", {
    day: "2026-12-15",
    sales: [
      {
        lines: [{ productId, quantity: 1, price: 100, noted }],
        ...{ paymentMethod: "cash", invoiceType: "B", customerId: null },
      },
    ],
    reading: null,
  });
export const pick = (app: SalesApp, productId: string, text: string): Promise<Response> =>
  save(app, productId, { text, isPicked: true });
export const remembered = (app: SalesApp): Promise<Selectable<Database["paper_text"]>[]> =>
  app.db.selectFrom("paper_text").selectAll().orderBy("text").execute();
export const change = (app: SalesApp, id: string, to: object): Promise<unknown> =>
  app.db.updateTable("product").set(to).where("id", "=", id).execute();
