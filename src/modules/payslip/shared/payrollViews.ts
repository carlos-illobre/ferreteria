// What the module's reads answer, for the host's screens (ADR-0061 §1). Amounts in cents.
import type { Month } from "./monthTypes";
import type { PendingDatum } from "./pendingData";
import type { BusinessData, EmployeeData } from "./peopleSchemas";
import type { ScaleContent } from "./scaleContent";
import type { Reading, SettingState } from "./settingReader";
import type { SettingId } from "./settings";
import type { Stay } from "./settledRows";

interface Stored {
  id: string;
  version: number;
}
// firstMonth: null in one loaded before it was asked.
export type StoredBusiness = Stored &
  Omit<BusinessData, "firstMonth"> & { hasLogo: boolean; firstMonth: string | null };
export type StoredEmployee = Stored & EmployeeData;

// version: the last one written, to write over it; null when nobody wrote any.
export type SettingView = Reading<unknown> & {
  setting: SettingId;
  version: number | null;
  // Of «Antigüedad desde», when they worked there before (RF-RS-09).
  earlier?: readonly Stay[];
};
// month: the one it is lacked in, and counts from once it is filled in.
export type OwnedDatum = PendingDatum & { ownerId: string; version: number | null; month: Month };

export interface ScaleView {
  state: SettingState;
  scale: ScaleContent | null;
  // Of the last one loaded, whatever its months.
  version: number | null;
  // Of the one shown, if someone confirmed it.
  savedAt: string | null;
}

export interface OrdinaryMonth {
  net: number;
  gross: number;
  cost: number;
  // In hand, with only what the agreement pays.
  leastNet: number;
  isBelowScale: boolean;
  // What the pay agreed adds to the scale.
  extra: number;
}

// What a voluntary extra would be from a month on, for which pay agreed, and what is missing to know it.
export interface WorkedExtra {
  lacking: PendingDatum["setting"][];
  extra: number | null;
  pay: unknown;
}
