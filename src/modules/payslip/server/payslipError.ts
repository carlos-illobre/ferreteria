// A refusal of the module's server: the HTTP status and the code the host answers with. The message is plain English for logs,
// and never carries an amount, a name or a CUIL.
export type PayslipStatus = 400 | 404 | 409;

export class PayslipError extends Error {
  constructor(
    readonly status: PayslipStatus,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}
