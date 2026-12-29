// CU-28 RF-CR-04 RF-CR-08 ADR-0062 §2: the store of the business Gmail's row in Claves de servicios: what the server sent (never a key), which window is open, what is on its way, why
// the last keys were not kept and, back from Google, what came of it.
import { signal, type Signal } from "@preact/signals";
import type { MailClientRefusal, MailConnectResult, MailData } from "@shared/mail/types";

export type GmailWindow = "client" | "disconnect" | "preview";

export interface Gmail {
  data: Signal<MailData>;
  open: Signal<GmailWindow | null>;
  isBusy: Signal<boolean>;
  refusal: Signal<MailClientRefusal | null>;
  // As a key's window (ADR-0049 §3.1): the last try could not reach the server, or the person had to confirm again.
  hasFailed: Signal<boolean>;
  isConfirmedAgain: Signal<boolean>;
  back: MailConnectResult | null;
}

export const createGmail = (data: MailData, back: MailConnectResult | null): Gmail => ({
  data: signal(data),
  open: signal(null),
  isBusy: signal(false),
  refusal: signal(null),
  hasFailed: signal(false),
  isConfirmedAgain: signal(false),
  back,
});
