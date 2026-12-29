// RF-US-10 (ADR-0031 §6): a request that met an expired session in the middle of a task opens the sign-in over the
// screen, which stays as it is, and goes again once the user is in. Not the sign-in's own requests, nor before
// anyone was in (the app then opens Ingreso: app/session.ts), nor on Ingreso itself. If someone else came in (another
// phone approved the code), what waited was the other account's: it is dropped, as «cancelled», and the screen opens
// again for whoever is in now (followAccount).
import { offlineDevice } from "@domain/Offline/offlineDevice";
import { HttpError } from "@lib/http/HttpError";
import { findScreen } from "./findScreen";
import { frameAlerts } from "./frame/frameAlerts";
import { session } from "./session";

const SIGN_IN = /^\/api\/login\/(fingerprint|qr|signOut)/;

const untilSignedIn = (): Promise<void> =>
  new Promise((resolve) => {
    const stop = frameAlerts.isSessionExpired.subscribe((isExpired) => {
      if (isExpired) return;
      stop();
      resolve();
    });
  });

const isAsked = (path: string): boolean =>
  !SIGN_IN.test(path) && Boolean(session.user.email) && findScreen(location.pathname)?.id !== "login";

export const signInAgain = async (path: string): Promise<boolean> => {
  if (!isAsked(path)) return false;
  const before = session.user.email;
  // That session is over: it does not open without internet either. What waits to be sent stays.
  void offlineDevice.forget();
  frameAlerts.isSessionExpired.value = true;
  await untilSignedIn();
  if (session.user.email === before) return true;
  throw new HttpError({ kind: "cancelled", status: 401, code: null, message: "Another account signed in." });
};
