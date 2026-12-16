// The mock backend (ADR-0046): api.ts re-exports it until its slice connects it, with these same exports.
import { mockDelay } from "@lib/dev/mockDelay";

// What the sign-in answers: in, in on a phone with no fingerprint yet (CU-01 «la primera vez»), or an
// account nobody authorized (CU-01 step 2).
export type SignInResult = "in" | "firstTime" | "denied";

// Mock until the backend exists: Google says who it is and the backend checks the address is authorized.
export const getGoogleSignIn = async (): Promise<SignInResult> => {
  await mockDelay(900);
  return "in";
};

// RF-US-02: on the computer, the signed-in phone read its code and its owner put the fingerprint.
export const getPhoneScan = async (): Promise<SignInResult> => {
  await mockDelay(1600);
  return "in";
};

// CU-01: the fingerprint of this phone, registered the first time.
export const saveFingerprint = async (): Promise<void> => mockDelay(1100);

// RF-US-02 on the phone: the computer's code is read; once the fingerprint is put, the computer goes in.
export const saveComputerSignIn = async (step: "read" | "fingerprint"): Promise<void> =>
  mockDelay(step === "read" ? 1500 : 1600);
