// RF-GE-02: a save the server refused with one of these codes, and what is thrown instead: nothing was done and nothing
// failed, the screen asks again.
import { HttpError } from "@lib/http/HttpError";

export const refusedAs = (error: unknown, codes: string[]): HttpError | null =>
  error instanceof HttpError && error.code !== null && codes.includes(error.code)
    ? new HttpError({ kind: "cancelled", status: error.status, code: error.code, message: "Asked again." })
    : null;
