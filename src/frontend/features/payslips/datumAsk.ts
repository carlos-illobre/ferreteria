// RF-RS-60: a datum opened to fill it in or change it.
import type { SettingId } from "@modules/payslip/shared/settings";

export interface DatumAsk {
  ownerId: string;
  ownerName: string;
  setting: SettingId;
  content: unknown;
  until: string | null;
  // The version to write over; null, nobody filled it in yet.
  version: number | null;
}

// What a window gives to be saved.
export interface DatumAnswer {
  from: string;
  content: unknown;
  until?: string;
}
