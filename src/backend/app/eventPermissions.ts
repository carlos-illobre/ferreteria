// What each event asks of whoever receives it (ADR-0047 §4): any of these permissions, or none. A channel lets
// nothing through that its screen's request would not: «el catálogo cambió» asks what the catalogue asks, and the
// delivery note's photo what Recepción asks, and a product's what saving it asks. The phone as the computer's reader
// needs none (RF-US-22).
import type { PermissionId } from "@modules/access/shared/types";
import { catalogReaders } from "@shared/catalog/catalogReaders";
import type { ServerEvents } from "@shared/events/types";

export const eventPermissions: Record<keyof ServerEvents, readonly PermissionId[]> = {
  presence: [],
  accountRemoved: [],
  permissionsChanged: [],
  catalogChanged: catalogReaders,
  scan: [],
  phoneScan: [],
  askPhoto: ["receive.save"],
  deliveryPhoto: ["receive.save"],
  askProductPhoto: ["products.edit"],
  productPhoto: ["products.edit"],
  userAccessChanged: ["users.access"],
  backupChanged: ["backups.manage"],
  employeePhone: ["payroll.issue"],
  processesChanged: ["processes.view"],
};
