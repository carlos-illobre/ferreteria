// RF-RS-60 to RF-RS-63: every datum of an owner as a month reads it, with the version to write over: the last one, also when it counts
// from a later month.
import type { Kysely } from "kysely";
import type { Month } from "../shared/monthTypes";
import type { SettingView } from "../shared/payrollViews";
import { readerFor } from "../shared/settingReader";
import { settingIds, settings } from "../shared/settings";
import { earlierOf, shownContent } from "../shared/shownReading";
import { lastVersion } from "../shared/lastVersion";
import { ownerRecord } from "./ownerRecord";
import type { PayslipTables } from "./tables";

export const readSettings = async (
  db: Kysely<PayslipTables>,
  ownerId: string,
  month: Month,
): Promise<SettingView[]> => {
  const { kind, record } = await ownerRecord(db, ownerId);
  const read = readerFor(record, month);
  return settingIds
    .filter((id) => settings[id].owner === kind)
    .map((setting) => {
      const reading = read(setting);
      const { state, from, until, source } = reading;
      const version = lastVersion(record.rows.filter((row) => row.setting === setting));
      const shown = { content: shownContent(reading), ...earlierOf(record, setting) };
      return { setting, state, from, until, source, version, ...shown };
    });
};
