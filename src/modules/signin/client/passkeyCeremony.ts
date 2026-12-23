// ADR-0053 §1 (CU-01, RF-US-09, RF-US-29): the browser's side of a passkey, the fingerprint the phone asks for. The
// browser library is fetched only when a ceremony starts; the options and the answers are WebAuthn's JSON, as the
// server's operations give and read them.
import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
  RegistrationResponseJSON,
} from "@simplewebauthn/browser";

// Registers this phone's passkey with the options of fingerprintOptions; saveFingerprint reads the answer.
export const createPasskey = async (
  optionsJSON: PublicKeyCredentialCreationOptionsJSON,
): Promise<RegistrationResponseJSON> => {
  const { startRegistration } = await import("@simplewebauthn/browser");
  return startRegistration({ optionsJSON });
};

// Signs a challenge with the phone's passkey (unlock, confirm, approve a computer's code).
export const signWithPasskey = async (
  optionsJSON: PublicKeyCredentialRequestOptionsJSON,
): Promise<AuthenticationResponseJSON> => {
  const { startAuthentication } = await import("@simplewebauthn/browser");
  return startAuthentication({ optionsJSON });
};

// The browser's answer when the person closes the fingerprint prompt or lets it time out.
export const isCeremonyCancelled = (error: unknown): boolean =>
  error instanceof Error && (error.name === "NotAllowedError" || error.name === "AbortError");
