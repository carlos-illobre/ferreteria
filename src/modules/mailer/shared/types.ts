// What the host and its screens know of a mail (ADR-0062 §1 and §3, RF-CR-02, RF-CR-08).

// sending: on its way to Google; sent: Google took it (nobody knows whether it arrived); failed: Google surely did not send it; unknown: no
// answer, so nobody knows; notSent: this installation does not send (RF-CR-12).
export type MailState = "sending" | "sent" | "failed" | "unknown" | "notSent";

// Why it failed: Google cut the permission (cut), does not take the project's keys (client), the project does not have the Gmail API
// on (apiOff), the mailbox reached its limit (limit), Google refused the mail (refused) or did not answer before the mail was handed over (unreachable).
export type MailFailure = "cut" | "client" | "apiOff" | "limit" | "refused" | "unreachable";

export type AttachmentKind = "pdf" | "image";

// One thing the host sends mails for (RF-CR-02, RF-CR-06): its name, the permission it asks for (the host checks it), its fixed subject and text, built from
// the parameters, and what it attaches.
export interface MailUse<P> {
  id: string;
  name: string;
  permission: string;
  subject: (params: P) => string;
  text: (params: P) => string;
  // The name the mail shows for who sends it, next to the address; without one, only the address.
  sender?: (params: P) => string;
  attachment: AttachmentKind | null;
}

export interface ShownMail {
  id: string;
  // What it was about: the host's id.
  targetId: string | null;
  state: MailState;
  failure: MailFailure | null;
  to: string;
  subject: string;
  attachmentName: string | null;
  // ISO instants: when it was asked for, and when it ended.
  askedAt: string;
  endedAt: string | null;
}
