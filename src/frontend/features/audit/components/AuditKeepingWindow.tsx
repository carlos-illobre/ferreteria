// CU-21 RF-AU-15 RF-AU-16 ADR-0050 §7: how long the activity is kept and how often the record checks itself: the window
// of both numbers, read each time it opens.
import type { JSX } from "preact";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { getAuditKeeping } from "../api";
import { AuditKeepingDialog } from "./AuditKeepingDialog";

export const AuditKeepingWindow = ({ onClose }: { onClose: () => void }): JSX.Element | null => {
  const data = useLoaded(getAuditKeeping);
  return data ? (
    <AuditKeepingDialog data={data} onSaved={onClose} onStale={onClose} onClose={onClose} />
  ) : null;
};
