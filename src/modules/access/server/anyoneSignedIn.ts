// What allow.signedIn tells the host's onPermissionUsed (ADR-0047 §1): no permission let the action through, anyone
// signed in may do it (RF-US-22). It is no id of a catalogue: those are «group.name».
export const anyoneSignedIn = "signedIn";
