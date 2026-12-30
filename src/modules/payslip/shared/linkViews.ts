// RF-RS-40 RF-RS-67 RF-RS-70 ADR-0063: what the module's reads answer of the phones an employee linked and of the links sent. Instants, ISO.
export interface LinkedPhone {
  id: string;
  linkedAt: string;
}

// ended: another was sent after it, or who gets the mails changed.
export type LinkState = "live" | "ended" | "expired";

export interface SentLink {
  // How it went out, as the host knows it; null: nobody wrote it.
  mailId: string | null;
  state: LinkState;
  expiresAt: string;
  // The first time somebody opened the receipt with it.
  openedAt: string | null;
}
