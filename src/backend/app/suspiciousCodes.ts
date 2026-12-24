// The refusals the screens never cause (RF-AU-11, ADR-0050 §5, ADR-0052 §6): a screen neither offers nor sends what
// the person's permissions do not allow, nor a body or a query without the shape the server expects, nor the key of an
// action on another one. Not here, since normal use causes them (S5 SRV-1, SRV-11): a value out of its bounds
// (invalid_value: a text too long), a file too big (body_too_large) and an address that is gone (404: an old link). They go to Anomalías («Pedido que la
// pantalla no ofrece»), never to the audit: its skip and the anomalies' suspicious codes read this one list.
export const suspiciousCodes = [
  "no_permission",
  "not_own_permission",
  "own_super_admin",
  "exclusive_permission",
  "unknown_permission",
  "needs_permission",
  "invalid_body",
  "invalid_query",
  "idempotency_key_reused",
] as const;
