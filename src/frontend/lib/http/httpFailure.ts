// Tests only (ADR-0046): what a store test makes an api.ts reject with («error al guardar», «sesión vencida»,
// «sin conexión»…), with the status the server or the network gives it.
import { HttpError, type HttpErrorKind } from "./HttpError";

export const httpFailure = (kind: HttpErrorKind): HttpError =>
  new HttpError({ kind, status: kind === "sessionExpired" ? 401 : 0, code: null, message: kind });
