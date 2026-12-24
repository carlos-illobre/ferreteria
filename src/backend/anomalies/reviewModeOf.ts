// CU-03, RF-AN-04, RF-US-29: how this person reviews an anomaly of a kind they see, when not as always: not at all
// («none», without its permission to review) or after confirming who acts («confirm», an exclusive one).
import type { AnomalyKindDeclaration, AnomalyViewer } from "@modules/anomalies/shared/types";
import { anomalySetup } from "@backend/app/anomalies";
import type { Anomaly } from "@shared/anomalies/types";
import { permissionCatalog } from "@shared/roles/permissionCatalog";

export const reviewModeOf = (kindId: string, viewer: AnomalyViewer): Pick<Anomaly, "reviewMode"> => {
  // The module lists only the catalog's kinds.
  const { reviewWith } = anomalySetup.kinds.get(kindId) as AnomalyKindDeclaration;
  if (!viewer.can(reviewWith)) return { reviewMode: "none" };
  return permissionCatalog.confirm.has(reviewWith) ? { reviewMode: "confirm" } : {};
};
