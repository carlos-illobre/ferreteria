// CU-01 RF-US-01 RF-US-02 RF-US-09: Ingreso against the backend (ADR-0031); mocks/api.ts has the same exports. The
// fingerprint's ceremonies are the sign-in module's (ADR-0053 §1), which fetches the browser's part only when used.
import { listenServerEvent } from "@lib/events/listenServerEvent";
import { http } from "@lib/http/http";
import { HttpError } from "@lib/http/HttpError";
import { httpSettings } from "@lib/http/httpSettings";
import { apiVersionHeader } from "@modules/request-guard/shared/protocol";
import { createPasskey, signWithPasskey } from "@modules/signin/client/passkeyCeremony";
import type {
  CodeComputer,
  CodeStep,
  CodeWait,
  ComputerCode,
  Device,
  GoogleResult,
} from "@modules/signin/shared/types";
import type { Installation, SignedInAccount } from "@shared/login/types";
import type { ComputerQr } from "./computerQr";
import { qrPath } from "./qrPath";

// ADR-0047 §4: with what the person may do now.
export const getAccount = (): Promise<SignedInAccount> => http.get("/api/login/account");

// RF-CF-21 (S7 UI-5): which installation answers, also without a session.
export const getInstallation = (): Promise<{ installation: Installation }> =>
  http.get("/api/login/installation");

// RF-US-07: a session is the server's; only the mocks' is always there.
export const isSessionSimulated: boolean = false;

// RF-US-01: the browser goes to Google and comes back to /?google=<result> (Ingreso): this never resolves.
export const getGoogleSignIn = async (device: Device): Promise<GoogleResult> => {
  location.assign(`/api/login/google?device=${device}`);
  return new Promise(() => undefined);
};

// CU-01 «la primera vez»: the phone's passkey, with the fingerprint; throws if it was cancelled or refused.
export const saveFingerprint = async (): Promise<void> => {
  const options = await http.post<Parameters<typeof createPasskey>[0]>("/api/login/fingerprint/new", {});
  await http.post("/api/login/fingerprint/save", await createPasskey(options));
};

// RF-US-09: the fingerprint of the day unlocks the phone's session. 401: nothing to unlock with (Google again).
export const saveFingerprintSignIn = async (): Promise<void> => {
  const options = await http.post<Parameters<typeof signWithPasskey>[0]>(
    "/api/login/fingerprint/options",
    {},
  );
  await http.post("/api/login/fingerprint/unlock", await signWithPasskey(options));
};

// RF-US-29 (ADR-0047 §8): the fingerprint again before a change of power confirms this session; throws if it was
// cancelled or refused (409 no_fingerprint: this phone has none registered).
export const saveFingerprintConfirm = async (): Promise<void> => {
  const options = await http.post<Parameters<typeof signWithPasskey>[0]>("/api/login/confirm/options", {});
  await http.post("/api/login/confirm/fingerprint", await signWithPasskey(options));
};

// RF-US-29 on the computer: this session asks for it (never a plain link: audit S1 SRV-6), Google asks for the
// account again and the browser comes back to `back`, the screen that asked, with ?google=<GoogleConfirmResult>:
// this never resolves.
export const getGoogleConfirm = async (back: string): Promise<never> => {
  const { url } = await http.post<{ url: string }>("/api/login/confirm/google", { back });
  location.assign(url);
  return new Promise(() => undefined);
};

// RF-AU-10: «Cancelar» on the request to confirm who acts, for the audit. Nothing waits for it.
export const saveConfirmCancelled = async (): Promise<void> => {
  await http.post("/api/login/confirm/cancelled", {});
};

// «Salir»: the session ends on the server too.
export const deleteSession = async (): Promise<void> => {
  await http.post("/api/login/signOut", {});
};

// RF-US-31: the event channel says this session's account was taken away (a request hears it as 401
// account_removed: lib/http). Returns the function that stops listening.
export const listenAccountRemoved = (listener: () => void): (() => void) =>
  listenServerEvent("accountRemoved", listener);

// RF-US-24 (ADR-0047 §4): the event channel says this user's roles, or a role's permissions, changed: the account is
// asked again. Returns the function that stops listening.
export const listenPermissionsChanged = (listener: () => void): (() => void) =>
  listenServerEvent("permissionsChanged", listener);

// RF-US-02 on the computer (ADR-0031 §4): a new one-time code, drawn as its QR.
export const saveComputerCode = async (): Promise<ComputerQr> => {
  const { code, secret, seconds } = await http.post<ComputerCode>("/api/login/qr/new", {});
  return { modules: await qrPath(code), secret, seconds };
};

// ADR-0030 §4: the computer's own channel, without session: the step of its code after the one it knows, once it
// happens. A plain fetch: a wait is no save to measure (time.save), and the computer drops it when the code changes.
export const waitComputerCode = async (
  secret: string,
  after: CodeWait,
  signal?: AbortSignal,
): Promise<CodeStep> => {
  const response = await fetch("/api/login/qr/wait", {
    method: "POST",
    body: JSON.stringify({ secret, after }),
    headers: { "Content-Type": "application/json", [apiVersionHeader]: String(httpSettings.apiVersion) },
    ...(signal ? { signal } : {}),
  });
  if (!response.ok)
    throw new HttpError({ kind: "loadFailed", status: response.status, code: null, message: "wait" });
  return ((await response.json()) as { step: CodeStep }).step;
};

// Only the sample code of the mocks is read by tapping it.
export const simulatedCodeRead: (() => void) | null = null;

// The computer trades its approved code and its secret for its session.
export const saveComputerSignIn = async (secret: string): Promise<void> => {
  await http.post("/api/login/qr/enter", { secret });
};

// RF-US-02 on the phone: its own camera reads the computer's code (ADR-0035).
export const isCodeSimulated: boolean = false;

// The computer's code it read: which computer asked for it. 401: this phone has no session (it signs in first).
export const saveCodeRead = async (code: string): Promise<CodeComputer> =>
  (await http.post<{ computer: CodeComputer }>("/api/login/qr/read", { code })).computer;

// ADR-0031 §4: a fresh fingerprint answers the challenge the server keeps with the code read, and approves it (it
// also unlocks this phone for the day): the computer goes in. 409: this phone has no fingerprint registered.
export const saveCodeApproval = async (code: string): Promise<void> => {
  const options = await http.post<Parameters<typeof signWithPasskey>[0]>("/api/login/qr/options", { code });
  await http.post("/api/login/qr/approve", { code, assertion: await signWithPasskey(options) });
};
