// A refusal of the sign-in module (ADR-0053 §1): the host answers it as { code, message } with its status
// (ADR-0028 §7). The codes are stable, so the host may treat some as suspicious.
export type SigninStatus = 400 | 401 | 403 | 409 | 410 | 429 | 503;

export class SigninError extends Error {
  constructor(
    readonly status: SigninStatus,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}
