// The mock backend (ADR-0046): what api.ts exports, answered in memory for pnpm dev, the previews, the visual
// tests and the stores' tests.
import type { CodeApproved } from "../api";
import { fingerprintMark } from "../fingerprintMark";
import { mockDelay } from "@lib/dev/mockDelay";
import { HttpError } from "@lib/http/HttpError";
import { signedInPermissions } from "@domain/mocks/roles";
import type {
  CodePurpose,
  CodeRead,
  CodeStep,
  CodeWait,
  Device,
  GoogleResult,
} from "@modules/signin/shared/types";
import type { Installation, InstallationAnswer, SignedInAccount } from "@shared/login/types";
import { securityLimits } from "@shared/security/securityLimits";
import type { ComputerQr, ConfirmQr } from "../computerQr";
import { qrPath } from "@domain/QrCode/qrPath";

// RF-CF-21 S7 SRV-1: ?ambiente=preproduccion (or =desconocido) on the first address opened, as the server of
// preproduction (or one that does not know its environment) would say it.
const installations: Record<string, Installation> = {
  preproduccion: "preproduction",
  desconocido: "unknown",
};
const asked = new URLSearchParams(globalThis.location?.search).get("ambiente") ?? "";
const installation: Installation = installations[asked] ?? "usual";

// The invented user of the previews; never personal data (docs/ux/lineamientos.md). Like the first invented user of
// the common data, its roles let it do everything (ADR-0047 §6).
export const getAccount = async (): Promise<SignedInAccount> => ({
  account: { name: "Usuario de prueba", email: "usuario1@ejemplo.com", initials: "UP" },
  fingerprint: { registeredOn: "02/12" },
  permissions: signedInPermissions(),
  // Always a new session: «Salir» and coming back in work with sample data too.
  sessionRef: crypto.randomUUID(),
  // On at first, on the computer (RF-SC-02).
  offline: { isOn: globalThis.matchMedia?.("(min-width: 900px)").matches ?? true, hours: 12 },
  asksBeforeCharge: true,
});

export const getInstallation = async (): Promise<InstallationAnswer> => ({ installation });

// The sample user is always signed in: the computer's Ingreso does not go on to Vender, or it could not be seen.
export const isSessionSimulated: boolean = true;

// Google says who it is and the backend checks the address is authorized (CU-01 steps 1–2).
export const getGoogleSignIn: (device: Device) => Promise<GoogleResult> = async () =>
  mockDelay<GoogleResult>(900, "in");

// RF-US-02 on the computer: the sample code; the first one starts at 0:44 (lineamientos [OK]).
let codes = 0;
// Of an invented site, the same wherever the previews run: its drawing never changes, and scanned it opens nothing.
const sampleLink = (): string =>
  `https://ferrebress.ejemplo.com/#qr=${String(codes).padStart(22, "AbCdEfGhIjKlMnOpQrSt-_")}`;
export const saveComputerCode = async (): Promise<ComputerQr> => {
  codes += 1;
  const drawing = await qrPath(sampleLink());
  return { ...drawing, secret: "sample", seconds: codes === 1 ? 44 : securityLimits.computerCodeSeconds };
};

// RF-US-06: the same sample code, to connect a phone.
export const saveConnectCode = async (): Promise<ComputerQr> => ({
  ...(await qrPath(sampleLink())),
  secret: "sample",
  seconds: securityLimits.computerCodeSeconds,
});

// RF-US-29: how confirming on the computer goes, to see it in the previews (lib/dev/mockConfirm asks for it):
// ?confirmar=refused|expired|otherAccount|noFingerprint; anything else, approved.
const confirming = (): string =>
  new URLSearchParams(globalThis.location?.search).get("confirmar") ?? "approved";
const afterRead = (): Promise<CodeStep> => {
  if (confirming() === "expired") return new Promise(() => undefined);
  return mockDelay<CodeStep>(1600, confirming() === "refused" ? "refused" : "approved");
};
export const saveConfirmCode: (step?: string) => Promise<ConfirmQr> = async () => ({
  ...(await qrPath(sampleLink())),
  secret: "sample",
  seconds: securityLimits.computerCodeSeconds,
  hasFingerprint: confirming() !== "noFingerprint",
});

// Nobody reads the sample code until it is tapped (simulatedCodeRead); the fingerprint then takes a moment.
let read: ((step: CodeStep) => void) | null = null;
export const waitComputerCode: (
  secret: string,
  after: CodeWait,
  signal?: AbortSignal,
) => Promise<CodeStep> = async (_, after) =>
  after === "new" ? new Promise((resolve) => (read = resolve)) : afterRead();

// lineamientos «Ingreso en la computadora» [OK]: with sample data, tapping the code plays the phone reading it.
export const simulatedCodeRead: (() => void) | null = () =>
  read?.(confirming() === "otherAccount" ? "otherAccount" : "read");

// The computer goes in with its approved code.
export const saveComputerSignIn: (secret: string) => Promise<void> = async () => undefined;

// The fingerprint's failures, to see them in the previews: /?fingerprint=offline|limited|failed|fresh (fresh: Google
// more than 10 minutes ago, so a new fingerprint is not registered, RF-US-33).
const failures: Record<string, HttpError> = {
  offline: new HttpError({ kind: "offline", status: 0, code: null, message: "offline" }),
  limited: new HttpError({ kind: "saveFailed", status: 429, code: "too_many_attempts", message: "limited" }),
  failed: new HttpError({ kind: "saveFailed", status: 500, code: "server_failure", message: "failed" }),
  fresh: new HttpError({ kind: "saveFailed", status: 403, code: "fresh_sign_in_needed", message: "fresh" }),
};
const samplePasskey = "sample-passkey";
const fingerprint = async (): Promise<void> => {
  await mockDelay(1100);
  const failure = failures[new URLSearchParams(globalThis.location?.search).get("fingerprint") ?? ""];
  if (failure) throw failure;
};

// RF-US-29: the fingerprint again before a change of power (/?fingerprint=… shows its failures too), or none
// registered on this phone (?confirmar=noFingerprint).
export const saveFingerprintConfirm: (step?: string) => Promise<void> = async () => {
  await fingerprint();
  if (confirming() === "noFingerprint")
    throw new HttpError({ kind: "saveFailed", status: 409, code: "no_fingerprint", message: "none" });
};

// CU-01: the fingerprint of this phone, registered the first time.
export const saveFingerprint = async (): Promise<string> => {
  await fingerprint();
  return samplePasskey;
};

// RF-US-09: the fingerprint of the day.
export const saveFingerprintSignIn = saveFingerprint;

// RF-US-02 on the phone: no camera opens; the sample code is read after a moment and tells which computer asked for
// it; once the fingerprint is put the computer goes in. To see the other cases in the previews: on another network,
// /?network=other; ?scan=confirm (to confirm a change), connect (to connect this phone), cancelled (the fingerprint, by hand), noFingerprint, noSession
// or expired.
export const isCodeSimulated: boolean = true;
const query = (name: string): string | null => new URLSearchParams(globalThis.location?.search).get(name);
const refusal = (status: number, code: string): HttpError =>
  new HttpError({ kind: "saveFailed", status, code, message: code });
const samplePurposes = ["confirm", "connect"] as const;
export const saveCodeRead: (code: string) => Promise<CodeRead> = async () => {
  await mockDelay(1500);
  if (query("scan") === "expired") throw refusal(410, "code_expired");
  return {
    computer: {
      browser: "Chrome",
      system: "Windows",
      askedAt: "10:00",
      isSameNetwork: query("network") !== "other",
      purpose: samplePurposes.find((purpose) => purpose === query("scan")) ?? "enter",
    },
    isSignedIn: query("scan") !== "noSession",
  };
};
const cancelled = new DOMException("Cancelled", "NotAllowedError");
const approvalFailures: Record<string, Error> = {
  cancelled,
  noSession: cancelled,
  noFingerprint: refusal(409, "no_fingerprint"),
};
export const saveCodeApproval: (
  code: string,
  purpose: CodePurpose,
  passkeyId: string | null,
) => Promise<CodeApproved> = async (_, purpose) => {
  const failure = approvalFailures[query("scan") ?? ""];
  // The cancelled one is of a phone that has its fingerprint.
  if (failure && query("scan") === "cancelled") fingerprintMark.set(samplePasskey);
  if (failure) throw failure;
  await mockDelay(1600);
  return { passkeyId: samplePasskey, isPhoneIn: purpose !== "confirm" };
};
export const saveCodeRefusal: (code: string) => Promise<void> = async () => undefined;

// «Salir».
export const deleteSession: (ref: string | null) => Promise<void> = async () => undefined;

// RF-AU-10: there is no audit without the server.
export const saveConfirmCancelled = async (): Promise<void> => undefined;

// RF-US-31: the invented account is never taken away.
export const listenAccountRemoved: (listener: () => void) => () => void = () => () => undefined;

// RF-US-24: nobody changes the invented account's roles.
export const listenPermissionsChanged: (listener: () => void) => () => void = () => () => undefined;
