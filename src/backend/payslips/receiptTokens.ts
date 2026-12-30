// RF-RS-68 ADR-0063: the token of a receipt's link: random, in the only letters no mail program cuts at the end of an address. Only its hash is kept.
import { randomBytes } from "node:crypto";
import { securityLimits } from "@shared/security/securityLimits";

export const receiptTokens = {
  make: (): string => randomBytes(securityLimits.receiptTokenBytes).toString("hex"),
};
