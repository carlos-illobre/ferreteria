// ADR-0037, CU-26: every day, each salary receipt approved and not issued once the days to pay its month are over opens its anomaly, once
// per approval; what moves the receipt closes it (payslips/closeUnissued.ts).
import { businessDay } from "@backend/app/businessDay";
import { openAnomaly } from "@backend/app/openAnomaly";
import { monthName } from "@modules/payslip/shared/monthName";
import { isPayLate } from "@shared/payslips/isPayLate";
import { unissuedKey } from "@shared/payslips/unissuedKey";
import type { DailyTask } from "./runDailyTasks";

export const dailyTask: DailyTask = async ({ db, clock }) => {
  const now = clock();
  const approved = await db
    .selectFrom("payslip_receipt")
    .select(["id", "month", "approved_at as approvedAt"])
    .where("status", "=", "approved")
    .$narrowType<{ approvedAt: string }>()
    .execute();
  for (const { id, month, approvedAt } of approved.filter((one) => isPayLate(one.month, businessDay(now))))
    await openAnomaly(db, {
      type: "receiptUnissued",
      key: unissuedKey({ id, approvedAt }),
      subject: `${monthName(month)} de ${month.slice(0, 4)}`,
      data: { month },
      originId: id,
      userId: null,
      now,
    });
};
