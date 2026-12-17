// CU-01 RF-US-01 RF-US-09: Ingreso against the backend (ADR-0031); mocks/api.ts has the same exports. The passkey
// part of the browser (SimpleWebAuthn) is fetched only when the fingerprint is used.
import { http } from "@lib/http/http";
import type { Account, Device, GoogleResult } from "@shared/login/types";

// The computer's QR (RF-US-02) comes with its own slice (V2).
export { getPhoneScan, saveComputerSignIn } from "./mocks/api";

export const getAccount = (): Promise<Account> => http.get("/api/login/account");

// RF-US-01: the browser goes to Google and comes back to /login?google=<result>: this never resolves.
export const getGoogleSignIn = async (device: Device): Promise<GoogleResult> => {
  location.assign(`/api/login/google?device=${device}`);
  return new Promise(() => undefined);
};

// CU-01 «la primera vez»: the phone's passkey, with the fingerprint; throws if it was cancelled or refused.
export const saveFingerprint = async (): Promise<void> => {
  const { startRegistration } = await import("@simplewebauthn/browser");
  const optionsJSON = await http.post<Parameters<typeof startRegistration>[0]["optionsJSON"]>(
    "/api/login/fingerprint/new",
    {},
  );
  await http.post("/api/login/fingerprint/save", await startRegistration({ optionsJSON }));
};

// RF-US-09: the fingerprint of the day unlocks the phone's session. 401: nothing to unlock with (Google again).
export const saveFingerprintSignIn = async (): Promise<void> => {
  const { startAuthentication } = await import("@simplewebauthn/browser");
  const optionsJSON = await http.post<Parameters<typeof startAuthentication>[0]["optionsJSON"]>(
    "/api/login/fingerprint/options",
    {},
  );
  await http.post("/api/login/fingerprint/unlock", await startAuthentication({ optionsJSON }));
};

// «Salir»: the session ends on the server too.
export const deleteSession = async (): Promise<void> => {
  await http.post("/api/login/signOut", {});
};
