// P-21: Actividad's list and filters, for every piece of the screen (read it with useActivity).
import { createContext } from "preact";
import type { ActivityActions } from "./activityActions";
import type { Activity } from "./createActivity";

export type ActivityStore = Activity & ActivityActions;

export const AuditContext = createContext<ActivityStore | null>(null);
