// RF-RS-11 RF-RS-61: «Lo que falta completar» in a month: each datum with whose it is, once, of everyone who works in it.
import type { Kysely } from "kysely";
import type { Month, MonthNews } from "../shared/monthTypes";
import type { PendingDatum } from "../shared/pendingData";
import { type OwnerKind, settings } from "../shared/settings";
import { settledMonthOf } from "./settledMonthOf";
import { agreementId, type PayslipTables } from "./tables";

export type OwnedDatum = PendingDatum & { ownerId: string };

const noNews: MonthNews = {
  ...{ absences: 0, extraMinutes50: 0, extraMinutes100: 0, minutesAboveDay: 0, holidays: 0, holidaysOff: 0 },
};

export const listPending = async (db: Kysely<PayslipTables>, month: Month): Promise<OwnedDatum[]> => {
  const employees = await db
    .selectFrom("payslip_employee")
    .select(["id", "business_id"])
    .where((eb) => eb.or([eb("left_on", "is", null), eb("left_on", ">=", `${month}-01`)]))
    .where("started_on", "<=", `${month}-31`)
    .orderBy("name")
    .execute();
  const found = new Map<string, OwnedDatum>();
  for (const { id, business_id: business } of employees) {
    const owners: Record<OwnerKind, string> = { employee: id, business, agreement: agreementId };
    const { pending } = await settledMonthOf(db, id, { month, news: noNews });
    for (const datum of pending) {
      const ownerId = owners[datum.setting === "scale" ? "agreement" : settings[datum.setting].owner];
      found.set(`${ownerId} ${datum.setting}`, { ownerId, ...datum });
    }
  }
  return [...found.values()];
};
