// RF-RS-11 RF-RS-61: «Lo que falta completar» in a month: each datum with whose it is, once, of everyone who works in it.
import type { Kysely } from "kysely";
import type { Month, MonthNews } from "../shared/monthTypes";
import type { OwnedDatum } from "../shared/payrollViews";
import { type OwnerKind, settings } from "../shared/settings";
import { lastVersion } from "../shared/lastVersion";
import { settleMonth } from "../shared/settleMonth";
import { readRecord } from "./readRecord";
import { agreementId } from "../shared/agreementId";
import type { PayslipTables } from "./tables";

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
    const record = await readRecord(db, id);
    const { pending } = settleMonth(record, { month, news: noNews });
    for (const datum of pending) {
      const { setting } = datum;
      const ownerId = owners[setting === "scale" ? "agreement" : settings[setting].owner];
      const written =
        setting === "scale" ? record.scales : record.rows.filter((row) => row.setting === setting);
      const version = lastVersion(written);
      found.set(`${ownerId} ${setting}`, { ownerId, version, ...datum });
    }
  }
  return [...found.values()];
};
