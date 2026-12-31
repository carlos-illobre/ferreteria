// CU-03 RF-AN-04
import type { JSX } from "preact";
import { Notice } from "@modules/ui-kit/client/ui/index";
import type { Anomaly } from "@shared/anomalies/types";
import { reviewOf } from "../reviewOf";

// Under an open anomaly the person only sees: who reviews it (RF-AN-04).
export const ReviewNote = ({ anomaly }: { anomaly: Anomaly }): JSX.Element | null =>
  anomaly.review || reviewOf(anomaly) !== "none" ? null : (
    <Notice tone="neutral" icon="eye" isInline>
      Podés verla. Marcarla revisada lo hace quien tiene «Resolver anomalías del negocio».
    </Notice>
  );
