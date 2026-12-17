// The one HTTP client of the app (ADR-0028 §6–8): JSON in and out, the contract version on every request,
// an Idempotency-Key on every action, and failures as a typed HttpError. A feature's api.ts changes only its
// body to use it. It also carries the device's measures (ADR-0024 §4): how long screens and saves take, and the
// outages it sees.
import { HttpError, type HttpErrorKind, type HttpErrorProps } from "./HttpError";
import { httpMetrics } from "./httpMetrics";
import { httpSettings } from "./httpSettings";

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

// The server answers `{ code, message }`; a proxy in between (a 502 page) may not.
const failure = async (response: Response, method: Sent["method"]): Promise<HttpError> => {
  const sent: unknown = await response.json().catch(() => null);
  const { code = null, message = response.statusText } = (sent ?? {}) as Partial<
    Pick<HttpErrorProps, "code" | "message">
  >;
  const kind = kindOf(response.status, method);
  if (kind === "oldVersion") httpSettings.onOldVersion();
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
    // GET asks again every time: an unchanged answer comes back as 304 and the browser reuses its copy.
    cache: "no-cache",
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

// RF-US-10: an expired session asks to sign in again over the screen, then the same request goes again (with
// the same Idempotency-Key); what was loaded is not lost.
const failed = async <T>(path: string, sent: Sent, response: Response): Promise<T> => {
  const isAgain = response.status === 401 && (await httpSettings.signInAgain?.(path));
  if (isAgain) return request<T>(path, sent);
  throw await failure(response, sent.method);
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
