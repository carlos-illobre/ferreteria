// CU-21 RF-AU-16: what was typed for a number of the activity record: a whole number within its range, or null.
import type { AuditKeepingNumber } from "@shared/audit/keepingTypes";

export const keepingValue = ({ min, max }: AuditKeepingNumber, text: string): number | null => {
  const value = /^\d+$/.test(text.trim()) ? Number(text) : NaN;
  return value >= min && value <= max ? value : null;
};
