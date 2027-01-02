// Tests only (ADR-0046): the server with a product its supplier sells by the bag (the seed's wrench, at $ 50.000 and 4 counted, minimum 1), and
// the choice of what it is sold by. Each change is a second later than the one before, as they are in the shop.
import { seededApp } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import { postJson } from "@backend/app/postJson";
import { commonIds } from "@backend/db/seed/commonIds";
import type { Selectable } from "kysely";
import type { Database } from "@backend/db/schema";
import type { SaleUnit } from "@shared/sell/types";

export const bag = commonIds.products.wrench;

export const withBag = async <App extends TestApp>(app: App): Promise<App> => {
  await app.db
    .updateTable("product")
    .set({ list_price_e4: 500_000_000, stock_milli: 4000, is_counted: 1, min_stock_milli: 1000 })
    .where("id", "=", bag)
    .execute();
  return app;
};

export const bagApp = async (): Promise<TestApp> => withBag(await seededApp());

let second = 0;
export const later = (app: TestApp): void =>
  app.setNow(new Date(Date.parse("2026-12-16T15:00:01.000Z") + 1000 * second++).toISOString());

export const sellBy = async (
  app: TestApp,
  // The unit, how much of it what the list says brings and, in the same unit, whether it was wrong (null: it is not said); null: units.
  chosen: [SaleUnit, number, (boolean | null)?] | null,
  productId = bag,
): Promise<Response> => {
  later(app);
  const [unit, content, isCorrection = false] = chosen ?? [null, null];
  const said = isCorrection === null ? {} : { isCorrection };
  return app.request("/api/product/unit", postJson({ productId, unit, content, ...said }));
};

export const rowOfProduct = ({ db }: TestApp, id = bag): Promise<Selectable<Database["product"]>> =>
  db.selectFrom("product").selectAll().where("id", "=", id).executeTakeFirstOrThrow();

export const codeOf = async (response: Response): Promise<[number, string]> => [
  response.status,
  ((await response.json()) as { code: string }).code,
];
