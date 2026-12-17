// The mock backend (ADR-0046): what api.ts exports, answered in memory for pnpm dev, the previews, the visual
// tests and the stores' tests.
import { mockDelay } from "@lib/dev/mockDelay";
import { HttpError } from "@lib/http/HttpError";
import type { Account, Device, GoogleResult } from "@shared/login/types";

// The invented user of the previews; never personal data (docs/ux/lineamientos.md).
export const getAccount = async (): Promise<Account> => ({
  account: { name: "Usuario de prueba", email: "usuario1@ejemplo.com", initials: "UP" },
  fingerprint: { registeredOn: "02/12" },
});

// Google says who it is and the backend checks the address is authorized (CU-01 steps 1–2).
export const getGoogleSignIn: (device: Device) => Promise<GoogleResult> = async () =>
  mockDelay<GoogleResult>(900, "in");

// RF-US-02: on the computer, the signed-in phone read its code and its owner put the fingerprint.
export const getPhoneScan = async (): Promise<GoogleResult> => mockDelay<GoogleResult>(1600, "in");

// The fingerprint's failures, to see them in the previews: /login?fingerprint=offline|limited|failed.
const failures: Record<string, HttpError> = {
  offline: new HttpError({ kind: "offline", status: 0, code: null, message: "offline" }),
  limited: new HttpError({ kind: "saveFailed", status: 429, code: "too_many_attempts", message: "limited" }),
  failed: new HttpError({ kind: "saveFailed", status: 500, code: "server_failure", message: "failed" }),
};
const fingerprint = async (): Promise<void> => {
  await mockDelay(1100);
  const failure = failures[new URLSearchParams(globalThis.location?.search).get("fingerprint") ?? ""];
  if (failure) throw failure;
};

// CU-01: the fingerprint of this phone, registered the first time.
export const saveFingerprint = fingerprint;

// RF-US-09: the fingerprint of the day.
export const saveFingerprintSignIn = fingerprint;

// RF-US-02 on the phone: the computer's code is read; once the fingerprint is put, the computer goes in.
export const saveComputerSignIn = async (step: "read" | "fingerprint"): Promise<void> =>
  mockDelay(step === "read" ? 1500 : 1600);

// «Salir».
export const deleteSession = async (): Promise<void> => undefined;
