// What Privacidad gets from the server (RF-US-13, ADR-0031 §10): the email to ask for one's data, or null when the
// server has none (the page then says to ask at the shop).
export interface PrivacyContact {
  email: string | null;
}
