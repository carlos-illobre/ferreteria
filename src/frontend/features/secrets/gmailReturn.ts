// CU-28, ADR-0062 §2: back from Google, the server sends the browser to Claves de servicios with ?mail=<result>. The screen says it once, only when the state agrees (an address put together by
// hand says nothing), and the result leaves the address.
import type { MailConnection, MailConnectResult } from "@shared/mail/types";
import { mailConnectTexts } from "@shared/mail/mailConnectTexts";

const readReturn = (): MailConnectResult | null => {
  const url = new URL(location.href);
  const result = url.searchParams.get("mail");
  if (result === null || !Object.hasOwn(mailConnectTexts, result)) return null;
  url.searchParams.delete("mail");
  history.replaceState(history.state, "", url);
  return result as MailConnectResult;
};

export const gmailReturn = (connection: MailConnection): MailConnectResult | null => {
  const result = readReturn();
  if (connection === "closed") return null;
  return result === "connected" && connection !== "connected" ? null : result;
};
