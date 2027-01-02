// CU-13 step 4, RF-CO-04, RF-IN-09, CU-08: what a confirmed delivery note writes: the receiving and its lines, the
// invoice that came with it (Facturas shows it with its delivery note, CU-15) and the stock of each line, quantity
// × units per pack × what each one brings (RF-VE-18), through the ledger.
import type { Transaction } from "kysely";
import { businessDay } from "@backend/app/businessDay";
import { moveStock } from "@backend/app/moveStock";
import { newId } from "@backend/app/newId";
import type { Database } from "@backend/db/schema";
import type { SaveReceiving } from "@shared/receive/types";
import { toCents } from "@shared/units/toCents";
import { toE4 } from "@shared/units/toE4";
import type { EnteringLine } from "./receivedLines";

type Trx = Transaction<Database>;

export interface ToRecord {
  receiving: SaveReceiving;
  receivingId: string;
  supplierId: string;
  orderId: string | null;
  lines: EnteringLine[];
  now: Date;
}

const handInvoice = async (trx: Trx, given: ToRecord): Promise<void> => {
  const { invoice } = given.receiving;
  if (!invoice) return;
  const { now } = given;
  await trx
    .insertInto("supplier_invoice")
    .values({
      ...{ id: newId(now), supplier_id: given.supplierId, number: invoice.number },
      ...{ total_cents: toCents(invoice.total), due_day: invoice.dueDate, paid_day: null },
      ...{ receiving_id: given.receivingId, created_at: now.toISOString(), day: businessDay(now) },
    })
    .execute();
};

export const recordReceiving = async (trx: Trx, given: ToRecord): Promise<void> => {
  const { receiving, receivingId, now } = given;
  await trx
    .insertInto("receiving")
    .values({
      ...{ id: receivingId, supplier_id: given.supplierId, order_id: given.orderId },
      ...{
        number: receiving.number,
        note_day: receiving.date,
        created_at: now.toISOString(),
        day: businessDay(now),
      },
    })
    .execute();
  await trx
    .insertInto("receiving_line")
    .values(
      given.lines.map((line, position) => ({
        ...{ id: newId(now), receiving_id: receivingId, position, product_id: line.productId },
        ...{ read_text: line.readText, quantity_milli: Math.round(line.quantity * 1000) },
        ...{ units_per_pack: line.unitsPerPack, unit_price_e4: toE4(line.price) },
      })),
    )
    .execute();
  await handInvoice(trx, given);
};

export const enterStock = async (
  trx: Trx,
  {
    receivingId,
    userId,
    lines,
    now,
  }: { receivingId: string; userId: string; lines: EnteringLine[]; now: Date },
): Promise<void> => {
  for (const { productId, quantity, unitsPerPack, content } of lines)
    if (quantity > 0)
      await moveStock(trx, {
        ...{ kind: "receiving", productId, originId: receivingId, userId, now },
        quantityMilli: Math.round(quantity * unitsPerPack * content * 1000),
      });
};
