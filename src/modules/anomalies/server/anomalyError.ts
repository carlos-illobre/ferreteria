// A refusal of the module (ADR-0052 §1): the HTTP status and the body the host answers with, { code, message }.
// A missing permission is the host's own refusal (AnomalyViewer.require).
export type AnomalyStatus = 400 | 404 | 409;

export class AnomalyError extends Error {
  constructor(
    readonly status: AnomalyStatus,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}
