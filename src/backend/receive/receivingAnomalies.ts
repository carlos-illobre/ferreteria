// CU-13 «Anomalías que genera», RF-CO-07, RF-CO-08, RF-CO-09, RF-AN-03: what a receiving leaves in Anomalías: each
// product that arrived in another quantity than its order awaited (or was not ordered, or did not come), each one
// at a price off the order's by the threshold of Administración or more, each provisional product and a reading
// the employee corrected.
import type { Transaction } from "kysely";
import { openAnomaly } from "@backend/app/openAnomaly";
import { readParams } from "@backend/app/readParams";
import { sumBy } from "@shared/arrays/sumBy";
import { isPriceBefore } from "@shared/receive/isPriceBefore";
import type { TypedAnomaly } from "@shared/anomalies/types";
import type { Database } from "@backend/db/schema";
import { orderCode } from "@shared/orders/orderCode";
import type { OpenOrderRow } from "./openOrders";
import type { AwaitedLine } from "./orderLines";
import { provisionalAnomalies } from "./provisionalAnomalies";
import type { EnteringLine } from "./receivedLines";

type Trx = Transaction<Database>;
export type Found = TypedAnomaly & { key: string; subject: string };

export interface ReceivingFacts {
  receivingId: string;
  supplierId: string;
  supplier: string;
  // The note's number, or else the supplier's name.
  title: string;
  // The invoice's number, or else the note's: where the prices were read.
  invoiceNumber: string;
  lines: EnteringLine[];
  order: { row: OpenOrderRow; awaited: AwaitedLine[] } | null;
  isCorrected: boolean;
  userId: string;
  now: Date;
}

const differences = ({ receivingId, lines, order }: ReceivingFacts): Found[] => {
  if (!order) return [];
  const code = orderCode(order.row.number);
  // A provisional product was never ordered: it has its own anomaly.
  const listed = lines.filter(({ isProvisional }) => !isProvisional);
  // Two lines of one product are one arrival.
  const arrived = [...new Map(listed.map((line) => [line.productId, line])).values()].map(
    ({ productId, name }) => ({
      productId,
      name,
      quantity: sumBy(listed, (line) => (line.productId === productId ? line.quantity : 0)),
    }),
  );
  const notArrived = order.awaited
    .filter(({ productId, awaited }) => awaited > 0 && !lines.some((line) => line.productId === productId))
    .map(({ productId, name }) => ({ productId, name, quantity: 0 }));
  return [...arrived, ...notArrived].flatMap(({ productId, name, quantity }) => {
    const ordered = order.awaited.find((line) => line.productId === productId)?.awaited ?? 0;
    if (quantity === ordered) return [];
    const data = { orderCode: code, productId, ordered, received: quantity };
    return [
      { type: "receivingDifference" as const, key: `${receivingId}:${productId}`, subject: name, data },
    ];
  });
};

// RF-AN-03: off by the threshold's % or more; the same price, never. Nor the one before the order's discounts: taking the
// invoice's would lose them.
const isPriceOff = (price: number, ordered: AwaitedLine, thresholdE4: number): boolean => {
  if (isPriceBefore(price, ordered.priceBefore)) return false;
  const orderPrice = ordered.price;
  const off = Math.abs(Math.round(price * 100) - Math.round(orderPrice * 100));
  return off > 0 && off * 10_000 >= orderPrice * thresholdE4;
};

// Both without VAT (orderLines).
const prices = (facts: ReceivingFacts, thresholdE4: number): Found[] =>
  facts.lines.flatMap(({ productId, name, price }) => {
    const { order } = facts;
    const ordered = order?.awaited.find((line) => line.productId === productId);
    if (!order || !ordered || !isPriceOff(price, ordered, thresholdE4)) return [];
    const data = {
      ...{ productId, supplier: facts.supplier, orderCode: orderCode(order.row.number) },
      ...{ orderPrice: ordered.price, invoiceNumber: facts.invoiceNumber, invoicePrice: price },
    };
    return [{ type: "invoicePrice" as const, key: `${facts.receivingId}:${productId}`, subject: name, data }];
  });

const corrected = ({ receivingId, title, isCorrected }: ReceivingFacts): Found[] =>
  isCorrected
    ? [{ type: "readingCorrected" as const, key: receivingId, subject: title, data: { receivingId } }]
    : [];

export const receivingAnomalies = async (trx: Trx, facts: ReceivingFacts): Promise<void> => {
  const { priceDiff } = await readParams(trx);
  const found = [
    ...differences(facts),
    ...prices(facts, priceDiff),
    ...(await provisionalAnomalies(trx, facts)),
    ...corrected(facts),
  ];
  for (const anomaly of found)
    await openAnomaly(trx, { ...anomaly, originId: facts.receivingId, userId: facts.userId, now: facts.now });
};
