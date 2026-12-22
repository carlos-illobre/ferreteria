// The refusals the screens never cause (RF-AU-11, ADR-0050 §5, ADR-0052 §6): a screen neither offers nor sends what
// the person's permissions do not allow, nor a body out of its bounds (RNF-30). They go to Anomalías («Pedido que la
// pantalla no ofrece»), never to the audit: its skip and the anomalies' suspicious codes read this one list.
export const suspiciousCodes: readonly string[] = [
  "no_permission",
  "not_own_permission",
  "own_super_admin",
  "exclusive_permission",
  "unknown_permission",
  "needs_permission",
  "invalid_body",
];
