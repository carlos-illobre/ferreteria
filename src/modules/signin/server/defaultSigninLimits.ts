// The module's own numbers (ADR-0053 §2), for a host that keeps no file of its own: 30 and 7 days, 5 minutes of
// confirmation, 10 of fresh proof, 60 s codes, 10 per network and 1000 in all, 5 to confirm per account, 10 failures
// in 15 minutes, 20 good fingerprints of an account in 10 minutes.
import type { SigninLimits } from "./signinSetup";

export const defaultSigninLimits: SigninLimits = {
  phoneSessionDays: 30,
  computerSessionDays: 7,
  confirmationMinutes: 5,
  freshProofMinutes: 10,
  passkeyChallengeMinutes: 5,
  computerCodeSeconds: 60,
  computerCodesPerNetwork: 10,
  computerCodesInAll: 1000,
  confirmCodesPerAccount: 5,
  challengesPerCode: 5,
  signInFailures: 10,
  signInFailureMinutes: 15,
  clockToleranceMinutes: 5,
  fingerprintsPerAccount: 20,
  fingerprintMinutes: 10,
  googleReturnMinutes: 10,
};
