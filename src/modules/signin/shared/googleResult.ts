// How a return from Google ended (CU-01 steps 1–2): the server sends the browser back to the sign-in page with
// ?google=<result>. Anything else in the address is no result.
import type { GoogleResult } from "./types";

const results: readonly string[] = ["in", "denied", "limited", "failed"] satisfies GoogleResult[];

export const googleResult = (query: Record<string, string>): GoogleResult | null => {
  const result = query["google"] ?? "";
  return results.includes(result) ? (result as GoogleResult) : null;
};
