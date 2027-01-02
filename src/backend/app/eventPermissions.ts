// What each event asks of whoever receives it (ADR-0047 §4): any of these permissions, or none. A channel lets
// nothing through that its screen's request would not: «el catálogo cambió» asks what the catalogue asks, and the
// phone's photo what the screen it is for asks. The phone as the computer's reader needs none (RF-US-22).
import type { PermissionId } from "@modules/access/shared/types";
import { catalogReaders } from "@shared/catalog/catalogReaders";
import type { ServerEvents } from "@shared/events/types";
import type { PhotoAskId } from "@shared/phonePhoto/types";
import { purposePermissions } from "./photoPermissions";

type Needed<Data> = readonly PermissionId[] | ((data: Data) => readonly PermissionId[]);

// RF-GE-19: a photo, what the screen that asks for it does.
const photoPermission = ({ purpose }: PhotoAskId): PermissionId[] => [purposePermissions[purpose]];

const eventPermissions: { [K in keyof ServerEvents]: Needed<ServerEvents[K]> } = {
  presence: [],
  accountRemoved: [],
  permissionsChanged: [],
  catalogChanged: catalogReaders,
  scan: [],
  phoneScan: [],
  photoAsk: photoPermission,
  phonePhoto: photoPermission,
  saleRecorded: ["sales.view"],
  userAccessChanged: ["users.access"],
  listSheetChanged: ["lists.import"],
  backupChanged: ["backups.view"],
  recovering: [],
  employeePhone: ["payroll.issue"],
  processesChanged: ["processes.view"],
};

export const permissionsOfEvent = <K extends keyof ServerEvents>(
  name: K,
  data: ServerEvents[K],
): readonly PermissionId[] => {
  const needed: Needed<ServerEvents[K]> = eventPermissions[name];
  return typeof needed === "function" ? needed(data) : needed;
};
