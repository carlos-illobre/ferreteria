// RF-AN-02: without a way to resolve it in one tap, an anomaly is only marked reviewed: that one waits for the comment.
import type { Anomaly } from "@shared/anomalies/types";

const MARK_REVIEWED = "Marcar revisada";

export const needsComment = (anomaly: Anomaly): boolean => anomaly.fix === MARK_REVIEWED;
