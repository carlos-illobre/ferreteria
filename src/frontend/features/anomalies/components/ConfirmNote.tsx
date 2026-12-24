// CU-03 RF-AN-04 RF-US-29
import type { JSX } from "preact";
import { Notice } from "@modules/ui-kit/client/ui/index";
import type { Anomaly } from "@shared/anomalies/types";
import { reviewOf } from "../reviewOf";

// Over the buttons of an open anomaly of an exclusive permission: reviewing it asks to confirm who acts (RF-US-29).
export const ConfirmNote = ({ anomaly }: { anomaly: Anomaly }): JSX.Element | null =>
  anomaly.review || reviewOf(anomaly) !== "confirm" ? null : (
    <Notice tone="info" icon="shield-check" isInline>
      Te vamos a pedir que confirmes que sos vos.
    </Notice>
  );
