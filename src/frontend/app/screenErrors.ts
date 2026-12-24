// RF-AN-05 RF-AN-07 (ADR-0052 §5): the page's uncaught errors go to Anomalías by themselves, without showing anything:
// installed once at start and only on the real app, never with invented data (mocks, the public demo, the sample phone
// of Ingreso). Only from someone signed in, only errors of this build's own files, with the screen as it is declared
// (never the address with its ids). The version is the build's: the entry file's hash.
import { catchScreenErrors, type ErrorTarget } from "@modules/anomalies/client/catchScreenErrors";
import { HttpError } from "@lib/http/HttpError";
import { tell } from "@lib/http/tell";
import { isSessionSimulated } from "@features/login/api";
import { screenErrorPath } from "@shared/anomalies/screenErrorPath";
import { demoFrame } from "./demo/demoFrame";
import { findScreen } from "./findScreen";
import { session } from "./session";

// «…/assets/index-Ab12Cd34.js» → «Ab12Cd34».
const buildOf = (file: string): string => /-([\w-]{8})\.js$/.exec(file)?.[1] ?? "dev";

export const watchScreenErrors = (target: ErrorTarget): void => {
  if (isSessionSimulated || demoFrame.isOn) return;
  const ownFiles = `${location.origin}${import.meta.env.BASE_URL}assets/`;
  catchScreenErrors({
    target,
    version: buildOf(import.meta.url),
    screenOf: () => findScreen(location.pathname)?.path ?? "/",
    // S5 UI-6: a request refused or without connection: the server records its own.
    isExpected: (thrown) => thrown instanceof HttpError,
    isOwnFile: (file) => file.startsWith(ownFiles),
    send: (report) => (session.user.email ? tell(screenErrorPath, report) : undefined),
  });
};
