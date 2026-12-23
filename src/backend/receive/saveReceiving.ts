// POST /api/receive/save (CU-13 step 4, RF-CO-02, RF-CO-04, RF-CO-07, RF-CO-08, RF-IN-09; ADR-0022 §5): the
// delivery note confirmed, in one transaction: its lines recorded, the stock added (CU-08), the order moved on, the
// anomalies opened and the invoice that came with it handed to Facturas. The stock and the order change catalog
// rows, so every device hears of the new version once it commits (ADR-0029 §3); the reading's photo goes then too
// (RF-GE-07), or, typed by hand from it while no AI is chosen, stays as an example (RF-GE-10). The entry of the
// action counts its lines and says whether what was read was corrected (RF-AU-05, RF-AN-03).
import type { Context } from "hono";
import type { Transaction } from "kysely";
import type { AppEnv } from "@backend/app/appEnv";
import { auditSummary } from "@backend/app/audit";
import { ApiError } from "@modules/request-guard/server/apiError";
import { bumpCatalogVersion } from "@backend/app/bumpCatalogVersion";
import { events } from "@backend/app/events";
import { newId } from "@backend/app/newId";
import type { Database } from "@backend/db/schema";
import { confirmReading } from "@backend/reading/confirmReading";
import type { ReceivingSaved, SaveReceiving } from "@shared/receive/types";
import { noteAnswer } from "./noteAnswer";
import { enterStock, recordReceiving } from "./recordReceiving";
import { openOrderOf } from "./openOrders";
import { awaitedLines } from "./orderLines";
import { enteringLines, type EnteringLine } from "./receivedLines";
import { receivingAnomalies, type ReceivingFacts } from "./receivingAnomalies";
import { settleOrder } from "./settleOrder";

type Trx = Transaction<Database>;

interface Receiving {
  receiving: SaveReceiving;
  receivingId: string;
  userId: string;
  now: Date;
}

const supplierIdOf = async (trx: Trx, name: string): Promise<string> => {
  const supplier = await trx.selectFrom("supplier").select("id").where("name", "=", name).executeTakeFirst();
  if (!supplier) throw new ApiError(400, "unknown_supplier", "The supplier is not in the list.");
  return supplier.id;
};

// The open order and what it awaited before this receiving; null without one.
const orderOf = async (trx: Trx, supplierId: string): Promise<ReceivingFacts["order"]> => {
  const row = await openOrderOf(trx, supplierId);
  return row && { row, awaited: await awaitedLines(trx, row) };
};

// The products whose stock or order changed: every device gets their rows again.
const touchedIds = (lines: EnteringLine[], order: ReceivingFacts["order"]): string[] => [
  ...new Set([...lines, ...(order?.awaited ?? [])].map(({ productId }) => productId)),
];

// How Anomalías names what was received: the note by its number, else its supplier; its prices, by the invoice's.
const noteFacts = (receiving: SaveReceiving) => ({
  supplier: receiving.supplier,
  title: receiving.number || receiving.supplier,
  invoiceNumber: receiving.invoice?.number ?? receiving.number,
  isCorrected: receiving.reading !== null && receiving.reading.isCorrected,
});

const receive = async (trx: Trx, given: Receiving): Promise<ReceivingSaved & { version: number }> => {
  const { receiving, receivingId, userId, now } = given;
  const supplierId = await supplierIdOf(trx, receiving.supplier);
  const order = await orderOf(trx, supplierId);
  const lines = await enteringLines(trx, { supplierId, lines: receiving.lines, now });
  await recordReceiving(trx, { ...given, supplierId, orderId: order ? order.row.id : null, lines });
  await enterStock(trx, { ...given, lines });
  const orderStatus = order ? await settleOrder(trx, { order: order.row, lines, now }) : null;
  await receivingAnomalies(trx, {
    ...noteFacts(receiving),
    receivingId,
    supplierId,
    lines,
    order,
    userId,
    now,
  });
  return { receivingId, orderStatus, version: await bumpCatalogVersion(trx, touchedIds(lines, order)) };
};

export const saveReceiving = async (
  c: Context<AppEnv>,
  receiving: SaveReceiving,
): Promise<ReceivingSaved> => {
  const now = c.var.clock();
  const given = { receiving, receivingId: newId(now), userId: c.var.session.userId, now };
  const { version, ...saved } = await c.var.db.transaction().execute((trx) => receive(trx, given));
  events.sendAll("catalogChanged", { version });
  const corrected = noteFacts(receiving).isCorrected ? { corrected: 1 } : {};
  auditSummary({ counts: { lines: receiving.lines.length, ...corrected } });
  await confirmReading(c, receiving.reading, () => noteAnswer(c.var.db, receiving));
  return saved;
};
