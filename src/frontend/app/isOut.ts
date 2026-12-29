// CU-01 RF-US-31: out: no session. The sample phone of the computer's Ingreso is the app in a frame: it stays where it is. An account
// taken away leaves by itself (leaveRemoved), once the device forgot what it kept.
import { isTopPage } from "@lib/frame/isTopPage";
import { HttpError } from "@lib/http/HttpError";

export const isOut = (error: unknown): boolean =>
  error instanceof HttpError &&
  error.kind === "sessionExpired" &&
  error.code !== "account_removed" &&
  isTopPage();
