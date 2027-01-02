// CU-01 RF-US-01 RF-US-02 RF-US-09: Ingreso against the backend (ADR-0031); mocks/api.ts has the same exports. The
// fingerprint's ceremonies are the sign-in module's (ADR-0053 §1), which fetches the browser's part only when used.
import { listenServerEvent } from "@lib/events/listenServerEvent";
import { http } from "@lib/http/http";
import { HttpError } from "@lib/http/HttpError";
import { httpSettings } from "@lib/http/httpSettings";
import { apiVersionHeader } from "@modules/request-guard/shared/protocol";
import { createPasskey, signWithPasskey } from "@modules/signin/client/passkeyCeremony";
import type {
  CodePurpose,
  ComputerApproved,
  CodeRead,
  CodeStep,
  CodeWait,
  ComputerCode,
  ConfirmCode,
  Device,
  GoogleResult,
} from "@modules/signin/shared/types";
import type { InstallationAnswer, SignedInAccount } from "@shared/login/types";
import { leftSession } from "./leftSession";
import { computerLink } from "./computerLink";
import type { ComputerQr, ConfirmQr } from "./computerQr";
import { qrPath } from "@domain/QrCode/qrPath";

// ADR-0047 §4: with what the person may do now.
export const getAccount = (): Promise<SignedInAccount> => http.get("/api/login/account");

// RF-CF-21 (S7 UI-5): which installation answers, also without a session.
export const getInstallation = (): Promise<InstallationAnswer> => http.get("/api/login/installation");

// RF-US-07: a session is the server's; only the mocks' is always there.
export const isSessionSimulated: boolean = false;

// RF-US-01: the browser goes to Google and comes back to /?google=<result> (Ingreso): this never resolves.
export const getGoogleSignIn = async (device: Device): Promise<GoogleResult> => {
  leftSession.toGoogle();
  location.assign(`/api/login/google?device=${device}`);
  return new Promise(() => undefined);
};

// CU-01 «la primera vez»: the phone's passkey, with the fingerprint; throws if it was cancelled or refused.
// Answers which passkey it is.
export const saveFingerprint = async (): Promise<string> => {
  const options = await http.post<Parameters<typeof createPasskey>[0]>("/api/login/fingerprint/new", {});
  const passkey = await createPasskey(options);
  await http.post("/api/login/fingerprint/save", passkey);
  return passkey.id;
};

// RF-US-09: the fingerprint of the day unlocks the phone's session. 401: nothing to unlock with (Google again).
// Answers which passkey it was.
export const saveFingerprintSignIn = async (): Promise<string> => {
  const options = await http.post<Parameters<typeof signWithPasskey>[0]>(
    "/api/login/fingerprint/options",
    {},
  );
  const answer = await signWithPasskey(options);
  await http.post("/api/login/fingerprint/unlock", answer);
  return answer.id;
};

// RF-US-29 (ADR-0047 §8): the fingerprint again before a change of power confirms this session; throws if it was
// cancelled or refused (409 no_fingerprint: this phone has none registered).
export const saveFingerprintConfirm = async (step?: string): Promise<void> => {
  const options = await http.post<Parameters<typeof signWithPasskey>[0]>("/api/login/confirm/options", {
    step,
  });
  await http.post("/api/login/confirm/fingerprint", await signWithPasskey(options));
};

// RF-US-29 on the computer (ADR-0047 §8): this session's code for the phone to confirm who acts, drawn as its QR; its
// steps come through waitComputerCode. Approved, the server has already confirmed this session.
export const saveConfirmCode = async (step?: string): Promise<ConfirmQr> => {
  const answer = await http.post<ConfirmCode>("/api/login/confirm/code", { step });
  const { code, secret, seconds, hasFingerprint } = answer;
  return { ...(await qrPath(computerLink.of(code))), secret, seconds, hasFingerprint };
};

// RF-AU-10: «Cancelar» on the request to confirm who acts, for the audit. Nothing waits for it.
export const saveConfirmCancelled = async (): Promise<void> => {
  await http.post("/api/login/confirm/cancelled", {});
};

// «Salir»: the session ends on the server too, though the page loads again meanwhile (openFresh).
export const deleteSession = async (ref: string | null): Promise<void> => {
  await http.postLasting("/api/login/signOut", { ref });
};

// RF-US-31: the event channel says this session's account was taken away (a request hears it as 401
// account_removed: lib/http). Returns the function that stops listening.
export const listenAccountRemoved = (listener: () => void): (() => void) =>
  listenServerEvent("accountRemoved", listener);

// RF-US-24 (ADR-0047 §4): the event channel says this user's roles, or a role's permissions, changed: the account is
// asked again, also when it may have been missed. Returns the function that stops listening.
export const listenPermissionsChanged = (listener: () => void): (() => void) =>
  listenServerEvent("permissionsChanged", listener, { onMissed: listener });

// RF-US-02 on the computer (ADR-0031 §4): a new one-time code, drawn as its QR.
export const saveComputerCode = async (): Promise<ComputerQr> => {
  const { code, secret, seconds } = await http.post<ComputerCode>("/api/login/qr/new", {});
  return { ...(await qrPath(computerLink.of(code))), secret, seconds };
};

// RF-US-06 on a computer already in: a code that only connects a phone, drawn as its QR; its steps come through
// waitComputerCode. It never lets a computer in.
export const saveConnectCode = async (): Promise<ComputerQr> => {
  const { code, secret, seconds } = await http.post<ComputerCode>("/api/login/connect/code", {});
  return { ...(await qrPath(computerLink.of(code))), secret, seconds };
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

// The computer's code it read: which computer asked for it, and what for; and whether this phone has a session, which it
// does not need, but says what it lacks when it has no fingerprint.
export const saveCodeRead = (code: string): Promise<CodeRead> =>
  http.post<CodeRead>("/api/login/qr/read", { code });

// ADR-0031 §4: a fresh fingerprint answers a challenge the server keeps with the code read, and approves it: the
// computer goes in as whoever put it, whatever the session of this phone (its own, it unlocks for the day). 409: whoever
// is in here has no fingerprint registered. With nobody in, the options name no passkey: this phone's own, if it is
// known (passkeyId), so the fingerprint is asked at once and not which account. Answers which passkey it was, and
// whether this phone is in as whoever put it (never by a code to confirm).
// What the code is for goes in the address: the server refuses a code of another purpose (RF-US-29), so the phone
// never approves anything but what it showed.
const approvals: Record<CodePurpose, string> = {
  enter: "/api/login/qr/approve",
  confirm: "/api/login/qr/confirm",
  connect: "/api/login/qr/connect",
};
export interface CodeApproved {
  passkeyId: string;
  isPhoneIn: boolean;
}
export const saveCodeApproval = async (
  code: string,
  purpose: CodePurpose,
  passkeyId: string | null,
): Promise<CodeApproved> => {
  const options = await http.post<Parameters<typeof signWithPasskey>[0]>("/api/login/qr/options", { code });
  if (passkeyId && !options.allowCredentials?.length)
    options.allowCredentials = [{ id: passkeyId, type: "public-key", transports: ["internal"] }];
  const assertion = await signWithPasskey(options);
  const { phone } = await http.post<Partial<ComputerApproved>>(approvals[purpose], { code, assertion });
  return { passkeyId: assertion.id, isPhoneIn: phone === "in" || phone === "entered" };
};

// RF-US-29: «No, cancelar»: the person did not ask to confirm anything; the computer hears it.
export const saveCodeRefusal = async (code: string): Promise<void> => {
  await http.post("/api/login/qr/refuse", { code });
};
