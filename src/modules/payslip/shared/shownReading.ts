// RF-RS-09 RF-RS-61: how a datum is shown to whoever fills it in: one still missing says nothing, though the draft is worked out with
// something; and «Antigüedad desde» of whoever is hired again, when they worked there before.
import type { Reading } from "./settingReader";
import type { SettingId } from "./settings";
import type { PayrollRecord, Stay } from "./settledRows";

export const shownContent = ({ state, content }: Pick<Reading<unknown>, "state" | "content">): unknown =>
  state === "missing" ? null : content;

export const earlierOf = ({ employee }: PayrollRecord, setting: SettingId): { earlier?: readonly Stay[] } =>
  setting === "seniorityFrom" && employee.earlier?.length ? { earlier: employee.earlier } : {};
