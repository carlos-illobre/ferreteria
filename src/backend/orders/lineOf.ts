// CU-12: a line of an order as the screens show it, with the price and offer it was taken at (RF-LP-16) and, once
// something arrived, how much (RF-CO-06).
import type { Selectable } from "kysely";
import { fileUrl } from "@backend/app/fileUrl";
import { storedLineChain } from "@backend/app/storedChain";
import type { Database } from "@backend/db/schema";
import { dayMonth } from "@modules/es-ar/shared/dayMonth";
import type { OrderLine } from "@shared/orders/types";
import { fromE2 } from "@shared/units/fromE2";

export type LineRow = Selectable<Database["purchase_order_line"]> &
  Pick<Selectable<Database["product"]>, "name" | "code" | "thumb_hash" | "offer_until_day">;

const offerOf = ({ offer_price_e4, offer_until_day }: LineRow): OrderLine["offer"] =>
  offer_price_e4 === null
    ? null
    : { price: offer_price_e4 / 10_000, until: offer_until_day === null ? "" : dayMonth(offer_until_day) };

export const lineOf = (line: LineRow, isReceived: boolean): OrderLine => ({
  productId: line.product_id,
  name: line.name,
  code: line.code,
  // ADR-0026 §1: the small photo, for lists.
  photoUrl: fileUrl(line.thumb_hash),
  icon: null,
  listPrice: line.list_price_e4 / 10_000,
  offer: offerOf(line),
  quantity: line.quantity_milli / 1000,
  discounts: storedLineChain(line),
  discount: fromE2(line.discount_e2),
  received: isReceived ? line.received_milli / 1000 : null,
});
