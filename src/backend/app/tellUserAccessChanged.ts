// RF-US-38: somebody's roles, what one of them gives or who may sign in changed, and it is committed: the open screens that
// look at what a person can do ask for it again. It says nothing of whom, and goes only to whoever may look (eventPermissions).
import { events } from "./events";

export const tellUserAccessChanged = (): Promise<void> => events.sendAll("userAccessChanged", {});
