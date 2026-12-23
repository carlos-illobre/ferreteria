// ADR-0052 §2: who sees and reviews the business's anomalies (one pair for every area, not one per area), and how
// they repeat: one anomaly per case, forever (RF-AN-01).
export const businessKind = {
  seeWith: "anomalies.view",
  reviewWith: "anomalies.resolve",
  repeat: "once",
} as const;
