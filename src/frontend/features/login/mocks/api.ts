// The mock backend (ADR-0046): what api.ts exports, answered in memory for pnpm dev, the previews, the visual
// tests and the stores' tests.
import { mockDelay } from "@lib/dev/mockDelay";
import { HttpError } from "@lib/http/HttpError";
import { mockPermissionsOf } from "@domain/mocks/roles";
import type { CodeComputer, CodeStep, CodeWait, Device, GoogleResult } from "@modules/signin/shared/types";
import type { Installation, SignedInAccount } from "@shared/login/types";
import { securityLimits } from "@shared/security/securityLimits";
import type { ComputerQr } from "../computerQr";
import { qrSample } from "./qrSample";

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
  permissions: mockPermissionsOf("usuario1@ejemplo.com"),
  installation,
});

export const getInstallation = async (): Promise<{ installation: Installation }> => ({ installation });

// The sample user is always signed in: the computer's Ingreso does not go on to Vender, or it could not be seen.
export const isSessionSimulated: boolean = true;

// Google says who it is and the backend checks the address is authorized (CU-01 steps 1–2).
export const getGoogleSignIn: (device: Device) => Promise<GoogleResult> = async () =>
  mockDelay<GoogleResult>(900, "in");

// RF-US-02 on the computer: the sample code; the first one starts at 0:44 (lineamientos [OK]).
let codes = 0;
export const saveComputerCode = async (): Promise<ComputerQr> => {
  codes += 1;
  return codes === 1
    ? { modules: qrSample.first, secret: "sample", seconds: 44 }
    : { modules: qrSample.renew(), secret: "sample", seconds: securityLimits.computerCodeSeconds };
};

// Nobody reads the sample code until it is tapped (simulatedCodeRead); the fingerprint then takes a moment.
let read: ((step: CodeStep) => void) | null = null;
export const waitComputerCode: (
  secret: string,
  after: CodeWait,
  signal?: AbortSignal,
) => Promise<CodeStep> = async (_, after) =>
  after === "new" ? new Promise((resolve) => (read = resolve)) : mockDelay<CodeStep>(1600, "approved");

// lineamientos «Ingreso en la computadora» [OK]: with sample data, tapping the code plays the phone reading it.
export const simulatedCodeRead: (() => void) | null = () => read?.("read");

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
const fingerprint = async (): Promise<void> => {
  await mockDelay(1100);
  const failure = failures[new URLSearchParams(globalThis.location?.search).get("fingerprint") ?? ""];
  if (failure) throw failure;
};

// RF-US-29: the fingerprint again before a change of power (/?fingerprint=… shows its failures too).
export const saveFingerprintConfirm: () => Promise<void> = fingerprint;

// RF-US-29 on the computer: Google said it is the same account; back on the same screen.
export const getGoogleConfirm: (back: string) => Promise<never> = async (back) => {
  await mockDelay(900);
  location.assign(`${back}?google=confirmed`);
  return new Promise(() => undefined);
};

// CU-01: the fingerprint of this phone, registered the first time.
export const saveFingerprint = fingerprint;

// RF-US-09: the fingerprint of the day.
export const saveFingerprintSignIn = fingerprint;

// RF-US-02 on the phone: no camera opens; the sample code is read after a moment and tells which computer asked for
// it (on another network with /?network=other, to see it in the previews); once the fingerprint is put the computer
// goes in.
export const isCodeSimulated: boolean = true;
export const saveCodeRead: (code: string) => Promise<CodeComputer> = async () =>
  mockDelay(1500, {
    browser: "Chrome",
    system: "Windows",
    askedAt: "10:00",
    isSameNetwork: new URLSearchParams(globalThis.location?.search).get("network") !== "other",
  });
export const saveCodeApproval: (code: string) => Promise<void> = async () => mockDelay(1600);

// «Salir».
export const deleteSession = async (): Promise<void> => undefined;

// RF-AU-10: there is no audit without the server.
export const saveConfirmCancelled = async (): Promise<void> => undefined;

// RF-US-31: the invented account is never taken away.
export const listenAccountRemoved: (listener: () => void) => () => void = () => () => undefined;

// RF-US-24: nobody changes the invented account's roles.
export const listenPermissionsChanged: (listener: () => void) => () => void = () => () => undefined;
