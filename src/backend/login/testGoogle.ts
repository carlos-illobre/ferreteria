// Tests only (ADR-0046, ADR-0053 §4): the sign-in module's Google harness (googleFixtures) through Ferrebress's own
// server: its routes under /api/login, the Google client of A6 in the server's env (made up), the test's session.
import { vi } from "vitest";
import { testSessionCookie, type TestApp } from "@backend/app/testApp";
import {
  confirmWithGoogle as confirmThrough,
  madeUpGoogleClient,
  signInWithGoogle as signInThrough,
  type GoogleBrowser,
  type GoogleConfirm,
  type GoogleRun,
  type GoogleSignIn,
} from "@modules/signin/server/googleFixtures";

const browserOf = ({ request }: TestApp): GoogleBrowser => {
  vi.stubEnv("GOOGLE_CLIENT_ID", madeUpGoogleClient.id);
  vi.stubEnv("GOOGLE_CLIENT_SECRET", madeUpGoogleClient.secret);
  const paths = {
    start: "/api/login/google",
    callback: "/api/login/google/callback",
    confirm: "/api/login/confirm/google",
  };
  return { request, paths, session: testSessionCookie };
};

export const signInWithGoogle = (app: TestApp, run: GoogleSignIn): Promise<GoogleRun> =>
  signInThrough(browserOf(app), run);

export const confirmWithGoogle = (app: TestApp, run: GoogleConfirm): Promise<GoogleRun> =>
  confirmThrough(browserOf(app), run);
