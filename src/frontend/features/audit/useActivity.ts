// P-21: the screen's store, read by any of its pieces.
import { useStore } from "@modules/ui-kit/client/store/useStore";
import { AuditContext, type ActivityStore } from "./AuditContext";

export const useActivity = (): ActivityStore => useStore(AuditContext);
