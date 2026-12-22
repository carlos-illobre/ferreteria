// How a return from Google ended (CU-01 steps 1–2, RF-US-29): the server sends the browser back with
// ?google=<result>, to the sign-in page after signing in, or to the screen that asked after confirming. Anything else
// in the address is no result.
import type { GoogleConfirmResult, GoogleResult } from "./types";

const results: readonly string[] = ["in", "denied", "limited", "failed"] satisfies GoogleResult[];
const confirmResults: readonly string[] = [
  "confirmed",
  "otherAccount",
  "notConfirmed",
] satisfies GoogleConfirmResult[];

const resultOf = (query: Record<string, string>, known: readonly string[]): string | null => {
  const result = query["google"] ?? "";
  return known.includes(result) ? result : null;
};

export const googleResult = (query: Record<string, string>): GoogleResult | null =>
  resultOf(query, results) as GoogleResult | null;

export const googleConfirmResult = (query: Record<string, string>): GoogleConfirmResult | null =>
  resultOf(query, confirmResults) as GoogleConfirmResult | null;
