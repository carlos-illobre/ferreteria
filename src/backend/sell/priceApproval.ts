// RF-PR-13, ADR-0027 §3: the prices the server approved when «Cobrar» checked them, signed, so the charge sent
// up to 5 s later (and its retries) is recorded at those prices even if a list changed them meanwhile. HMAC-SHA256
// over each line's product, unit (RF-VE-18) and price per unit (ten-thousandths) and an expiry. The key is the instance's own, made at
// start like the computer's QR codes (modules/signin/server/computerCodes.ts): an approval does not outlive a
// restart, and the charge then answers «el precio cambió» as without one.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import type { SaleUnit } from "@shared/sell/types";
import { toE4 } from "@shared/units/toE4";

// The undo window plus time for «Reintentar».
const validMs = 10 * 60 * 1000;
const key = randomBytes(32);

export interface ApprovedLine {
  productId: string;
  unitPrice: number;
  unit?: SaleUnit | null | undefined;
}

type Signed = [string, number, SaleUnit | null];

interface Approved {
  lines: Signed[];
  until: number;
}

const signatureOf = (payload: string): Buffer => createHmac("sha256", key).update(payload).digest();

const linesOf = (lines: ApprovedLine[]): Signed[] =>
  lines.map(({ productId, unitPrice, unit = null }) => [productId, toE4(unitPrice), unit]);

export const approvePrices = (lines: ApprovedLine[], now: Date): string => {
  const approved: Approved = { lines: linesOf(lines), until: now.getTime() + validMs };
  const payload = Buffer.from(JSON.stringify(approved)).toString("base64url");
  return `${payload}.${signatureOf(payload).toString("base64url")}`;
};

const readApproval = (approval: string): Approved | null => {
  const [payload = "", signature = ""] = approval.split(".");
  const given = Buffer.from(signature, "base64url");
  const expected = signatureOf(payload);
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null;
  return JSON.parse(Buffer.from(payload, "base64url").toString()) as Approved;
};

// Never with more left than it ever lasts: a clock that was ahead when it was given, and is back (S11).
const isInTime = ({ until }: Approved, now: Date): boolean => {
  const left = until - now.getTime();
  return left >= 0 && left <= validMs;
};

// The same lines, in the same order, at the same prices, and not expired.
export const isApproved = (approval: string | undefined, lines: ApprovedLine[], now: Date): boolean => {
  const approved = approval === undefined ? null : readApproval(approval);
  if (approved === null || !isInTime(approved, now)) return false;
  return JSON.stringify(approved.lines) === JSON.stringify(linesOf(lines));
};
