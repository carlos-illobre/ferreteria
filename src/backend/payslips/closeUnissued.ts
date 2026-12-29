// CU-26 CU-03: a receipt that was approved and moves on (issued, changed or back to draft) is no longer waiting: its anomaly closes.
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { closeAnomaly } from "@backend/app/closeAnomaly";
import { unissuedKey } from "@shared/payslips/unissuedKey";

export const closeUnissued = async <T>(
  c: Context<AppEnv>,
  id: string,
  move: () => Promise<T>,
): Promise<T> => {
  const { db, clock } = c.var;
  const query = db.selectFrom("payslip_receipt").select("approved_at").where("id", "=", id);
  const approvedAt = (await query.executeTakeFirst())?.approved_at;
  const moved = await move();
  if (approvedAt)
    await closeAnomaly(db, { type: "receiptUnissued", key: unissuedKey({ id, approvedAt }), now: clock() });
  return moved;
};
