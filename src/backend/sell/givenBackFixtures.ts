// Tests only (ADR-0046, RF-VE-08): a sale voided or returned as its window does it: it asks what is given back, says it and
// sends what it said.
import { postJson } from "@backend/app/postJson";
import type { TestApp } from "@backend/app/testApp";
import { givenBack } from "@shared/sales/givenBack";
import type { AccountPaid, DaySale, DaySaleItem, PaidPart, SalesDay } from "@shared/sales/types";

const read = async <T>(app: TestApp, path: string): Promise<T> =>
  (await (await app.request(path)).json()) as T;

const itemsOf = async (app: TestApp, saleId: string): Promise<DaySaleItem[]> => {
  const { day } = await app.db
    .selectFrom("sale")
    .select("day")
    .where("id", "=", saleId)
    .executeTakeFirstOrThrow();
  const { sales } = await read<SalesDay>(app, `/api/sales/day?date=${day}`);
  return (sales.find(({ id }) => id === saleId) as DaySale).items;
};

const toldOf = async (
  app: TestApp,
  saleId: string,
  kept: { lineId: string; quantity: number }[],
): Promise<PaidPart[]> =>
  givenBack(await read<AccountPaid>(app, `/api/sales/accountPaid?saleId=${saleId}`), kept);

export const voidAsSaid = async (app: TestApp, saleId: string): Promise<Response> => {
  const body = { saleId, reason: "Se arrepintió", moneyBack: await toldOf(app, saleId, []) };
  return app.request("/api/sales/void", postJson(body));
};

// The line at a position, and how much of it comes back.
export const returnAsSaid = async (
  app: TestApp,
  saleId: string,
  { position, quantity }: { position: number; quantity: number },
): Promise<Response> => {
  const items = await itemsOf(app, saleId);
  const { lineId } = items[position] as DaySaleItem;
  const kept = items.map((item) =>
    item.lineId === lineId ? { ...item, quantity: item.quantity - quantity } : item,
  );
  const body = { saleId, reason: "Vino fallado", lines: [{ lineId, quantity }] };
  return app.request("/api/sales/return", postJson({ ...body, moneyBack: await toldOf(app, saleId, kept) }));
};
