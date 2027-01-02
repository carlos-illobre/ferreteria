// RF-CF-31 ADR-0048 §16: the places for a Google Drive of the copies, by number, and how each is called: never by its account
// (RF-CF-08). The first is the one of the account chosen when Ferrebress was installed.
import { securityLimits } from "../security/securityLimits";

export const driveSlots: readonly number[] = Array.from(
  { length: securityLimits.backupDrives },
  (_, at) => at + 1,
);

export const driveName = (slot: number): string => (slot === 1 ? "Google Drive" : `Google Drive ${slot}`);
