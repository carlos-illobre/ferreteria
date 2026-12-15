import { devCase } from "@lib/dev/devCase";

// What the sign-in answers: in, in on a phone with no fingerprint yet (CU-01 «la primera vez»), or an
// account nobody authorized (CU-01 step 2).
export type SignInResult = "in" | "firstTime" | "denied";

// ?case= (development only) picks the answer of each case of the mockup's «Estados» panel.
const cases: Record<string, SignInResult> = { first: "firstTime", denied: "denied" };
const resultOf = (): SignInResult => cases[devCase() ?? ""] ?? "in";
const after = (ms: number): Promise<void> => new Promise((resolve) => setTimeout(resolve, ms));

// Mock until the backend exists: Google says who it is and the backend checks the address is authorized.
export const getGoogleSignIn = async (): Promise<SignInResult> => {
  await after(900);
  return resultOf();
};

// RF-US-02: on the computer, the signed-in phone read its code and its owner put the fingerprint.
export const getPhoneScan = async (): Promise<SignInResult> => {
  await after(1600);
  return resultOf();
};

// CU-01: the fingerprint of this phone, registered the first time.
export const saveFingerprint = async (): Promise<void> => after(1100);

// RF-US-02 on the phone: the computer's code is read; once the fingerprint is put, the computer goes in.
export const saveComputerSignIn = async (step: "read" | "fingerprint"): Promise<void> =>
  after(step === "read" ? 1500 : 1600);
