// The refusal for touching what a fixed role keeps (RF-US-17): it is never deleted nor renamed, and the
// SuperAdministrador never changes.
import { AccessError } from "./accessError";

export const roleFixed = (): AccessError =>
  new AccessError(409, {
    code: "role_fixed",
    message: "A fixed role is never deleted, renamed nor changed by hand.",
  });
