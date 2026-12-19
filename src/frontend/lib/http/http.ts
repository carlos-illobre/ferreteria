// The one HTTP client of the app (ADR-0028 §6–8): JSON in and out, the contract version on every request,
// an Idempotency-Key on every action, and failures as a typed HttpError. A feature's api.ts changes only its
// body to use it. It also carries the device's measures (ADR-0024 §4): how long screens and saves take, and the
// outages it sees.
import { HttpError, type HttpErrorKind, type HttpErrorProps } from "./HttpError";
import { httpMetrics } from "./httpMetrics";
import { httpSettings, type PendingAction } from "./httpSettings";

interface Sent {
  method: "GET" | "POST";
  headers?: Record<string, string>;
  body?: BodyInit | null;
  keepalive?: boolean;
}

// RNF-20: a screen's data (GET) and a save (POST), from asking to the answer.
const timeNames = { GET: "time.screenOpen", POST: "time.save" } as const;

// No answer, or the proxy in front of the server could not reach it: the server is down for the device.
const isDown = (status: number): boolean => status >= 502 && status <= 504;

const kindOf = (status: number, method: Sent["method"]): HttpErrorKind => {
  if (status === 401) return "sessionExpired";
  if (status === 426) return "oldVersion";
  return method === "GET" ? "loadFailed" : "saveFailed";
};

// RF-US-31: the session's account was taken away; signing in again would not bring it back.
const ACCOUNT_REMOVED = "account_removed";
// RF-US-29: a change of power waits until the person confirms who acts.
const CONFIRM_NEEDED = "confirm_needed";

// Failures the app answers itself, whatever request met them: a new version (RF-GE-04), an account taken away.
const tellApp = (kind: HttpErrorKind, code: string | null): void => {
  if (kind === "oldVersion") httpSettings.onOldVersion();
  if (code === ACCOUNT_REMOVED) httpSettings.onAccountRemoved?.();
};

// The server answers `{ code, message }`; a proxy in between (a 502 page) may not.
const failure = async (response: Response, method: Sent["method"]): Promise<HttpError> => {
  const sent: unknown = await response.json().catch(() => null);
  const { code = null, message = response.statusText } = (sent ?? {}) as Partial<
    Pick<HttpErrorProps, "code" | "message">
  >;
  const kind = kindOf(response.status, method);
  tellApp(kind, code);
  return new HttpError({ kind, status: response.status, code, message });
};

const commonHeaders = (): Record<string, string> => {
  const metrics = httpMetrics.header(Date.now());
  return { "X-Api-Version": String(httpSettings.apiVersion), ...(metrics ? { "X-Metrics": metrics } : {}) };
};

// ADR-0027 §3: an action sent while the page is hidden may outlive it (the tab is closing). Only JSON actions:
// the browser caps what keepalive requests carry (64 KB), which a photo may pass.
const isHidden = (): boolean => typeof document !== "undefined" && document.visibilityState === "hidden";

const request = async <T>(path: string, sent: Sent): Promise<T> => {
  const { method, headers, body = null, keepalive } = sent;
  const started = performance.now();
  const response = await fetch(path, {
    method,
    body,
    keepalive: Boolean(keepalive),
    // RNF-29: the browser's cache keeps no answer (the server says no-store too).
    cache: "no-store",
    headers: { ...commonHeaders(), ...headers },
  }).catch((error: unknown) => {
    httpMetrics.failed(Date.now());
    throw new HttpError({ kind: "offline", status: 0, code: null, message: String(error) });
  });
  if (isDown(response.status)) httpMetrics.failed(Date.now());
  else httpMetrics.answered();
  if (!response.ok) return failed(path, sent, response);
  httpMetrics.add(timeNames[method], performance.now() - started);
  // Every answer is JSON (CONVENTIONS «Backend»): an action never answers an empty 204.
  return (await response.json()) as T;
};

// RF-US-29: a JSON action the server keeps until the person confirms who acts, to hand to confirmAgain.
const pendingOf = (path: string, { body, headers }: Sent): PendingAction | null => {
  const key = headers?.["Idempotency-Key"];
  return typeof body === "string" && key ? { path, body, key } : null;
};

// Whether the request may go again: once signed in (RF-US-10, not for an account taken away, RF-US-31) or once
// the person confirmed who acts (RF-US-29). Cancelling either leaves the failure.
const confirmedAgain = async (path: string, sent: Sent): Promise<boolean> => {
  const action = pendingOf(path, sent);
  return Boolean(action && (await httpSettings.confirmAgain?.(action)));
};

const isAgain = async (path: string, sent: Sent, error: HttpError): Promise<boolean> => {
  if (error.kind === "sessionExpired" && error.code !== ACCOUNT_REMOVED)
    return Boolean(await httpSettings.signInAgain?.(path));
  return error.code === CONFIRM_NEEDED && confirmedAgain(path, sent);
};

// An expired session asks to sign in again over the screen, a change of power to confirm who acts; then the same
// request goes again (with the same Idempotency-Key): what was loaded is not lost.
const failed = async <T>(path: string, sent: Sent, response: Response): Promise<T> => {
  const error = await failure(response, sent.method);
  if (await isAgain(path, sent, error)) return request<T>(path, sent);
  throw error;
};

// An action carries an Idempotency-Key: the same key on a retry makes the server do it once (ADR-0028 §6), so
// a caller that retries passes the key it used the first time.
export const http = {
  // What a screen shows: GET /api/<feature>/<screen>.
  get: <T>(path: string): Promise<T> => request<T>(path, { method: "GET" }),
  // What the user does: POST /api/<feature>/<action> with the intention, as JSON.
  post: <T>(path: string, body: unknown, key: string = crypto.randomUUID()): Promise<T> =>
    request<T>(path, {
      method: "POST",
      body: JSON.stringify(body),
      keepalive: isHidden(),
      headers: { "Content-Type": "application/json", "Idempotency-Key": key },
    }),
  // A file (an image already shrunk by lib/image, a sheet), as the raw body with its own type (ADR-0026).
  upload: <T>(path: string, file: Blob, key: string = crypto.randomUUID()): Promise<T> =>
    request<T>(path, {
      method: "POST",
      body: file,
      headers: { "Content-Type": file.type, "Idempotency-Key": key },
    }),
};
