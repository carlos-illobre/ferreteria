// The screens' catcher of unexpected errors (ADR-0052 §5, RF-AN-05, RF-AN-07): it listens to the page's uncaught
// errors and rejected promises and passes each report to the host's send. Only errors of the application's own files
// (isOwnFile), raised in one of them: «Script error.», extensions and scripts of another origin are left out. At most 5
// reports per page load and each signature once; never what the host expects (isExpected). It never retries, never
// shows anything, and a failure to send is not reported. Plain DOM TypeScript, no framework; stop() removes the
// listeners.
import { screenSignature } from "../shared/errorSignature";
import { redactText } from "../shared/redactText";
import type { ScreenErrorReport } from "../shared/screenErrorSchema";
import { stackFrames } from "../shared/stackFrames";

type Listener = (event: unknown) => void;

// The page (window), or any target with its two events.
export interface ErrorTarget {
  addEventListener(type: string, listener: Listener): void;
  removeEventListener(type: string, listener: Listener): void;
}

export interface ScreenErrorCatcher {
  target: ErrorTarget;
  send(report: ScreenErrorReport): unknown;
  version: string;
  // The current screen's route as it is declared (/product/:id), never the address with its ids.
  screenOf(): string;
  isOwnFile(file: string): boolean;
  // S5 UI-6: a failure the host expects and handles (a request refused, no connection: the server records its own),
  // never a screen error.
  isExpected?(thrown: unknown): boolean;
}

const perLoad = 5;

interface Thrown {
  name?: unknown;
  message?: unknown;
  stack?: unknown;
}

// The path of a file's address, without the site it came from.
const pathOf = (file: string): string => {
  try {
    return new URL(file).pathname;
  } catch {
    return file;
  }
};

// Chromium's stack starts with the message, which may bring lines that look like frames: they are left out. Firefox's
// and Safari's do not have it.
const afterMessage = (stack: string, message: string): string => {
  const at = stack.indexOf(message);
  return at < 0 ? stack : stack.slice(at + message.length);
};

// What an uncaught value tells, if it is an error: anything else (a string, «Script error.») has no stack.
const partsOf = (thrown: unknown): { name: string; message: string; stack: string } => {
  const { name, message, stack }: Thrown = Object(thrown);
  const said = String(message ?? "");
  return { name: String(name ?? "Error"), message: said, stack: afterMessage(String(stack ?? ""), said) };
};

const reportOf = (thrown: unknown, cause: ScreenErrorReport["cause"], catcher: ScreenErrorCatcher) => {
  const { name, message, stack } = partsOf(thrown);
  const all = stackFrames(stack);
  // Raised by another script (an extension around the page's own functions), it is not the application's.
  if (all[0] && !catcher.isOwnFile(all[0].file)) return null;
  const frames = all
    .filter(({ file }) => catcher.isOwnFile(file))
    .slice(0, 10)
    .map((frame) => ({ ...frame, file: pathOf(frame.file).slice(0, 120), fn: redactText(frame.fn, 80) }));
  if (frames.length === 0) return null;
  return {
    name: redactText(name, 60),
    message: redactText(message, 300),
    screen: catcher.screenOf().slice(0, 80),
    frames,
    version: catcher.version.slice(0, 40),
    cause,
  };
};

const deliver = (catcher: ScreenErrorCatcher, report: ScreenErrorReport): void => {
  void Promise.resolve()
    .then(() => catcher.send(report))
    .catch(() => undefined);
};

// Under the cap, and not one the host expects.
const isReported = (catcher: ScreenErrorCatcher, thrown: unknown, count: number): boolean =>
  count < perLoad && !catcher.isExpected?.(thrown);

export const catchScreenErrors = (catcher: ScreenErrorCatcher): (() => void) => {
  const sent = new Set<string>();
  const take = (thrown: unknown, cause: ScreenErrorReport["cause"]): void => {
    const report = isReported(catcher, thrown, sent.size) ? reportOf(thrown, cause, catcher) : null;
    if (!report || sent.has(screenSignature(report))) return;
    sent.add(screenSignature(report));
    deliver(catcher, report);
  };
  const onError: Listener = (event) => take((event as { error?: unknown }).error, "error");
  const onRejection: Listener = (event) => take((event as { reason?: unknown }).reason, "rejection");
  catcher.target.addEventListener("error", onError);
  catcher.target.addEventListener("unhandledrejection", onRejection);
  return () => {
    catcher.target.removeEventListener("error", onError);
    catcher.target.removeEventListener("unhandledrejection", onRejection);
  };
};
