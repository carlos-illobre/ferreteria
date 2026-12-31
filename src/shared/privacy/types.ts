// What Privacidad gets from the server (RF-US-13, ADR-0031 §10): the email to ask for one's data, or null when the
// server has none (the page then says to ask at the shop).
import type { AiUse } from "../reading/types";

export interface PrivacyContact {
  email: string | null;
  // Whether the photos of documents go to an AI now, and with which kind of account.
  ai: AiUse;
}
