// RF-US-24, ADR-0047 §4: once the transaction that changed someone's roles, or a role's permissions, committed, the
// open screens of each person it reached ask for their account again and redraw (the roles and the anchor call it),
// and so does whoever is looking at what one of them can do (RF-US-38).
import { events } from "./events";
import { tellUserAccessChanged } from "./tellUserAccessChanged";

export const tellPermissionsChanged = async (userIds: readonly string[]): Promise<void> => {
  if (userIds.length === 0) return;
  await Promise.all(userIds.map((userId) => events.send(userId, "permissionsChanged", {})));
  await tellUserAccessChanged();
};
