// RF-AU-09, RF-AU-10 (ADR-0050 §4): Google's return redirects whatever happened, so its audit reads how it ended from
// where it sends the browser (?google=…, googleResult.ts): back from confirming, a confirmation, rejected unless
// confirmed; otherwise a sign-in, which has a person only when someone came in.
import { auditSummary } from "@backend/app/audit";
import { googleConfirmResult } from "@modules/signin/shared/googleResult";

const codes = { otherAccount: "other_account", notConfirmed: "not_confirmed" } as const;

export const auditGoogleReturn = (response: Response): Response => {
  const back = new URL(response.headers.get("Location") as string, "http://localhost");
  const result = googleConfirmResult(Object.fromEntries(back.searchParams));
  if (result === "confirmed") auditSummary({ type: "login.confirmedGoogle" });
  else if (result !== null) auditSummary({ type: "login.confirmedGoogle", rejected: codes[result] });
  return response;
};
