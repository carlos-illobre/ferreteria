// RF-RS-70 ADR-0063 §4: the challenge a phone signs to open a receipt: when it was made and something random, signed with a key of this process. Nothing is kept
// of the ones asked for, so nobody, from however many networks, pushes out another person's. Kept, until they run out, are only the ones a linked phone
// already answered: each opens once.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { stillLasts } from "@modules/signin/server/stillLasts";

const timeBytes = 8;
const bodyBytes = timeBytes + 16;

export interface OpenChallenges {
  make: (now: Date) => Uint8Array<ArrayBuffer>;
  // Made here and still on time.
  isOurs: (challenge: string, now: Date) => boolean;
  // Once its answer proved good; false: it was used before.
  spend: (challenge: string, now: Date) => boolean;
}

export const createOpenChallenges = (lastsMs: number): OpenChallenges => {
  const key = randomBytes(32);
  const signatureOf = (body: Buffer): Buffer => createHmac("sha256", key).update(body).digest();
  // Until when each could be used again.
  const spent = new Map<string, number>();
  return {
    make: (now) => {
      const time = Buffer.alloc(timeBytes);
      time.writeBigUInt64BE(BigInt(now.getTime()));
      const body = Buffer.concat([time, randomBytes(bodyBytes - timeBytes)]);
      return Uint8Array.from(Buffer.concat([body, signatureOf(body)]));
    },
    isOurs: (challenge, now) => {
      const bytes = Buffer.from(challenge, "base64url");
      const body = bytes.subarray(0, bodyBytes);
      const signature = signatureOf(body);
      // Written in one way only: another way of writing the same bytes would open twice.
      const isWhole =
        bytes.length === bodyBytes + signature.length && bytes.toString("base64url") === challenge;
      if (!isWhole || !timingSafeEqual(bytes.subarray(bodyBytes), signature)) return false;
      return stillLasts(Number(body.readBigUInt64BE()) + lastsMs, lastsMs, now);
    },
    spend: (challenge, now) => {
      for (const [old, until] of spent) if (!stillLasts(until, lastsMs, now)) spent.delete(old);
      if (spent.has(challenge)) return false;
      spent.set(challenge, now.getTime() + lastsMs);
      return true;
    },
  };
};
