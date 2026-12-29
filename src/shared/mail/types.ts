// The business Gmail as Claves de servicios shows it (CU-28, RF-CR-04, RF-CR-08, ADR-0062 §2).
import type { InferOutput } from "valibot";
import type { MailState } from "@modules/mailer/shared/types";
import type { saveMailClientSchema } from "./schemas";

// closed: this installation connects no Gmail (preproduction, or one that does not know which it is); noClient: the keys of its Google project are not
// loaded; disconnected; connected.
export type MailConnection = "closed" | "noClient" | "disconnected" | "connected";

// What a mail would have said, where none goes out (RF-CR-12).
export interface MailPreview {
  to: string;
  subject: string;
  text: string;
  attachmentName: string | null;
}

export interface MailData {
  connection: MailConnection;
  // The id of the Google project's client, no secret; null: not loaded.
  clientId: string | null;
  // The mailbox connected, and since when (ISO).
  mailbox: { address: string; since: string } | null;
  // The last mail of «Probar» from this mailbox.
  lastTest: { state: MailState; text: string; preview: MailPreview | null } | null;
}

// How the consent at Google ended: sharedAccount, the account also enters Ferrebress (RF-CR-01); noSending, the permission to send was not
// given.
export type MailConnectResult = "connected" | "sharedAccount" | "noSending" | "notConnected";

export type SaveMailClient = InferOutput<typeof saveMailClientSchema>;

// Tested first (ADR-0049 §3.5): rejected, Google does not take the keys; unreachable, it did not answer.
export type MailClientRefusal = "rejected" | "unreachable";

export type SaveMailClientAnswer =
  { isSaved: true; data: MailData } | { isSaved: false; refusal: MailClientRefusal };
