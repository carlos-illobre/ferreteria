// RF-RS-67 ADR-0063 §1: the linkings under way: the QR, once, and what the phone that read it got, once. Only the last one of each employee is live: asking for
// another QR, closing its window, a phone linked or one taken off ends the ones before, whatever step they were in.
import { randomBytes } from "node:crypto";
import type { AuditReason } from "@modules/audit/shared/types";
import type { SignedInSession } from "@modules/signin/server/signinSetup";
import { securityLimits } from "@shared/security/securityLimits";
import { createOnceMemory } from "./onceMemory";

const { phoneCodeSeconds, phoneAnswerMinutes, receiptPageWaiting: most } = securityLimits;

export interface Linking {
  employeeId: string;
  // As they were when the QR was asked for: with another CUIL, it may be somebody else by now.
  taxId: string;
  // Who asked for it: the phone is linked in their name, while that session of theirs lasts.
  asker: SignedInSession;
  sessionHash: string;
  // Why they could, for Actividad.
  reasons: readonly AuditReason[];
}
interface Answering {
  linking: Linking;
  challenge: string;
}

const codes = createOnceMemory<Linking>({ lastsMs: phoneCodeSeconds * 1000, most });
const tickets = createOnceMemory<Answering>({ lastsMs: phoneAnswerMinutes * 60_000, most });
// By employee.
const live = new Map<string, Linking>();
const newSecret = (): string => randomBytes(24).toString("base64url");

const isLive = (linking: Linking): boolean => live.get(linking.employeeId) === linking;

const start = (linking: Linking, now: Date): string => {
  const code = newSecret();
  live.set(linking.employeeId, linking);
  codes.put(code, linking, now);
  return code;
};
const read = (code: string, now: Date): Linking | undefined => {
  const linking = codes.take(code, now);
  return linking && isLive(linking) ? linking : undefined;
};
const wait = (answering: Answering, now: Date): string => {
  const ticket = newSecret();
  tickets.put(ticket, answering, now);
  return ticket;
};
const answer = (ticket: string, now: Date): Answering | undefined => {
  const answering = tickets.take(ticket, now);
  return answering && isLive(answering.linking) ? answering : undefined;
};
const endAll = (employeeId: string): void => void live.delete(employeeId);

export const phoneLinkings = { start, read, wait, answer, isLive, endAll };
