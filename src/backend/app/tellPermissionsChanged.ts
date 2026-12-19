// RF-US-24, ADR-0047 §4: once the transaction that changed someone's roles, or a role's permissions, committed, the
// open screens of each person it reached ask for their account again and redraw (the roles and the anchor call it).
import { events } from "./events";

export const tellPermissionsChanged = async (userIds: readonly string[]): Promise<void> => {
  await Promise.all(userIds.map((userId) => events.send(userId, "permissionsChanged", {})));
};
