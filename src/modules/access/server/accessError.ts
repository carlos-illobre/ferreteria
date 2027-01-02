// A refusal of the module (ADR-0047 §2, §3): the HTTP status and the body the host answers with, { code, message }
// and, when one was missing, the permission (403 no_permission).
import type { PermissionId } from "../shared/types";

export type AccessStatus = 400 | 403 | 404 | 409;

export interface AccessRefusal {
  code: string;
  message: string;
  permission?: PermissionId;
  // 403 confirm_needed for one step only: the confirmation has to say it is for it.
  step?: string;
}

export class AccessError extends Error {
  constructor(
    readonly status: AccessStatus,
    readonly refusal: AccessRefusal,
  ) {
    super(refusal.message);
  }
}
