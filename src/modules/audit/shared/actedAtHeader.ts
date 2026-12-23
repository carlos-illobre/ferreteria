// The header a client sends on every action with the instant the person first tried it (ADR-0050 §4, RF-AU-06):
// the host reads it as the entry's deviceAt when the action left the device before it arrived.
export const actedAtHeader = "Acted-At";
