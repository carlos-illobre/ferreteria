// RF-AN-04: every permission that sees some kind of anomaly: what opens Anomalías (the menu, its count, the routes' guards).
// Written out so the first load does not bring every kind with its data (ADR-0006); anomalyCatalog.test.ts holds it to what the
// catalog says.
import type { PermissionId } from "@modules/access/shared/types";

export const anomalySeers: PermissionId[] = [
  "anomalies.view",
  "payroll.manage",
  "backups.manage",
  "anomalies.security",
  "secrets.manage",
  "anomalies.errors",
];
