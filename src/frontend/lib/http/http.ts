// The one HTTP client of the app (ADR-0028 §6–8): JSON in and out, the contract version on every request,
// an Idempotency-Key on every action, and failures as a typed HttpError. A feature's api.ts changes only its
// body to use it. It also carries the device's measures (ADR-0024 §4): how long screens and saves take, and the
// outages it sees; and on every action the instant the person first tried it (Acted-At, RF-AU-06).
import { firstTries } from "./firstTries";
import { HttpError, type HttpErrorKind } from "./HttpError";
import { httpMetrics } from "./httpMetrics";
import { httpSettings, type PendingAction } from "./httpSettings";
import {
  apiVersionHeader,
  idempotencyKeyHeader,
  type ErrorBody,
} from "@modules/request-guard/shared/protocol";
import { actedAtHeader } from "@modules/audit/shared/actedAtHeader";

interface Sent {
  method: "GET" | "POST";
  headers?: Record<string, string>;
  body?: BodyInit | null;
  keepalive?: boolean;
  // RF-US-29: a JSON action as it was sent, and the ones that go after it, kept if it waits for a confirmation.
  action?: PendingAction;
  after?: PendingAction[];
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
  const { code = null, message = response.statusText } = (sent ?? {}) as Partial<ErrorBody>;
  const kind = kindOf(response.status, method);
  tellApp(kind, code);
  return new HttpError({ kind, status: response.status, code, message });
};

const commonHeaders = (): Record<string, string> => {
  const metrics = httpMetrics.header(Date.now());
  return {
    [apiVersionHeader]: String(httpSettings.apiVersion),
    ...(metrics ? { "X-Metrics": metrics } : {}),
  };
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

// RF-US-29: a JSON action the server keeps until the person confirms who acts, with the ones that go after it, to
// hand to confirmAgain.
const pendingOf = ({ action, after = [] }: Sent): PendingAction[] | null =>
  action ? [action, ...after] : null;

// RF-US-29: whether the person confirmed who acts; null when there was nobody to ask (a file, before the app
// says how).
const confirmAnswer = async (sent: Sent): Promise<boolean | null> => {
  const actions = pendingOf(sent);
  const ask = httpSettings.confirmAgain;
  return actions && ask ? Boolean(await ask(actions)) : null;
};

// Confirmed, the same request goes again; cancelled, it fails as «cancelled»: nothing was done, nothing failed.
const afterConfirm = async <T>(path: string, sent: Sent, error: HttpError): Promise<T> => {
  const answer = await confirmAnswer(sent);
  if (answer) return request<T>(path, sent);
  if (answer === null) throw error;
  throw new HttpError({ kind: "cancelled", status: error.status, code: error.code, message: error.message });
};

// RF-US-10: signing in again over the screen, but not for an account taken away (RF-US-31).
const signedInAgain = async (path: string, error: HttpError): Promise<boolean> =>
  error.kind === "sessionExpired" &&
  error.code !== ACCOUNT_REMOVED &&
  Boolean(await httpSettings.signInAgain?.(path));

// An expired session asks to sign in again over the screen, a change of power to confirm who acts; then the same
// request goes again (with the same Idempotency-Key): what was loaded is not lost.
const failed = async <T>(path: string, sent: Sent, response: Response): Promise<T> => {
  const error = await failure(response, sent.method);
  if (error.code === CONFIRM_NEEDED) return afterConfirm<T>(path, sent, error);
  if (await signedInAgain(path, error)) return request<T>(path, sent);
  throw error;
};

// An action's own headers: its key and the instant it was first tried (RF-AU-06). Once saved, that instant is
// forgotten: the server has it.
type Tried = Pick<PendingAction, "key" | "actedAt">;
const sentOnce = async <T>(path: string, sent: Sent, { key, actedAt }: Tried): Promise<T> => {
  const headers = { ...sent.headers, [idempotencyKeyHeader]: key, [actedAtHeader]: actedAt };
  const answer = await request<T>(path, { ...sent, headers });
  firstTries.forget(key);
  return answer;
};

// ADR-0049 §3.1: an action that is not kept (isKept false) never reaches confirmAgain, which keeps it in the tab.
const postAction = <T>(action: PendingAction, after: PendingAction[] = [], isKept = true): Promise<T> =>
  sentOnce<T>(
    action.path,
    {
      method: "POST",
      body: action.body,
      keepalive: isHidden(),
      headers: { "Content-Type": "application/json" },
      ...(isKept ? { action, after } : {}),
    },
    action,
  );

const actionOf = (path: string, body: unknown, key: string): PendingAction => ({
  path,
  body: JSON.stringify(body),
  key,
  actedAt: firstTries.of(key),
});

// One action of a series: where it goes and its intention.
export interface PostStep<B> {
  path: string;
  body: B;
}

// An action carries an Idempotency-Key: the same key on a retry makes the server do it once (ADR-0028 §6), so
// a caller that retries passes the key it used the first time.
export const http = {
  // What a screen shows: GET /api/<feature>/<screen>.
  get: <T>(path: string): Promise<T> => request<T>(path, { method: "GET" }),
  // What the user does: POST /api/<feature>/<action> with the intention, as JSON.
  post: <T>(path: string, body: unknown, key: string = crypto.randomUUID()): Promise<T> =>
    postAction<T>(actionOf(path, body, key)),
  // RF-US-29: an action with nothing of its own (an empty body) that only makes the person confirm who acts before one
  // that must not wait for it (postUnkept). It waits like any action; back from confirming away from the page,
  // nothing goes again.
  prepare: <T>(path: string): Promise<T> =>
    postAction<T>({ ...actionOf(path, {}, crypto.randomUUID()), isPreparation: true }),
  // An action whose body must never be kept on the device (a key): if the server waits for a confirmation it fails
  // at once with confirm_needed, nothing kept nor asked; the caller confirms with prepare and sends it again.
  postUnkept: <T>(path: string, body: unknown): Promise<T> =>
    postAction<T>(actionOf(path, body, crypto.randomUUID()), [], false),
  // Several actions in turn, each once the one before is saved (onSaved says which). One that waits for a
  // confirmation (RF-US-29) keeps those after it too: on the computer the page goes to confirm, and they all go again
  // when it comes back (again).
  postEach: async <B>(steps: PostStep<B>[], onSaved: (body: B) => void): Promise<void> => {
    const sent = steps.map(({ path, body }) => ({ body, action: actionOf(path, body, crypto.randomUUID()) }));
    for (const [index, { body, action }] of sent.entries()) {
      await postAction(
        action,
        sent.slice(index + 1).map((next) => next.action),
      );
      onSaved(body);
    }
  },
  // RF-US-29: actions kept while the person confirmed who acts, in turn, as they were sent (the same body and key).
  again: async (actions: PendingAction[]): Promise<void> => {
    for (const [index, action] of actions.entries()) await postAction(action, actions.slice(index + 1));
  },
  // A file (an image already shrunk by lib/image, a sheet), as the raw body with its own type (ADR-0026).
  upload: <T>(path: string, file: Blob, key: string = crypto.randomUUID()): Promise<T> =>
    sentOnce<T>(
      path,
      { method: "POST", body: file, headers: { "Content-Type": file.type } },
      {
        key,
        actedAt: firstTries.of(key),
      },
    ),
};
