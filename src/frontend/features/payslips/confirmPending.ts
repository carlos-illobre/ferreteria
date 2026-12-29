// RF-RS-62: confirms what comes proposed, as it is, from this month on.
import type { ScaleContent } from "@modules/payslip/shared/scaleContent";
import type { PendingRow, SaveSetting } from "@shared/payslips/types";
import { saveScale, saveSetting } from "./api";

export const confirmPending = (
  { setting, ownerId, version: seen, content }: PendingRow,
  month: string,
  key: string,
): Promise<unknown> =>
  setting === "scale"
    ? saveScale({ seen, content: content as ScaleContent }, key)
    : // The server checks it as the datum's own.
      saveSetting({ ownerId, setting, seen, from: month, content } as SaveSetting, key);
