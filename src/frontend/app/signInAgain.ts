// RF-US-10 (ADR-0031 §6): a request that met an expired session in the middle of a task opens the sign-in over the
// screen, which stays as it is, and goes again once the user is in. Not the sign-in's own requests, nor before
// anyone was in (the app then opens Ingreso: app/session.ts), nor on Ingreso itself.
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

export const signInAgain = async (path: string): Promise<boolean> => {
  if (SIGN_IN.test(path) || !session.user.email || findScreen(location.pathname)?.id === "login")
    return false;
  frameAlerts.isSessionExpired.value = true;
  await untilSignedIn();
  return true;
};
