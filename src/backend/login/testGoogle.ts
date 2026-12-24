// Tests only (ADR-0046, ADR-0053 §4): the sign-in module's Google harness (googleFixtures) through Ferrebress's own
// server: its routes under /api/login, the Google client of A6 in the server's env (made up).
import { vi } from "vitest";
import type { TestApp } from "@backend/app/testApp";
import {
  madeUpGoogleClient,
  signInWithGoogle as signInThrough,
  type GoogleBrowser,
  type GoogleRun,
  type GoogleSignIn,
} from "@modules/signin/server/googleFixtures";

const browserOf = ({ request }: TestApp): GoogleBrowser => {
  vi.stubEnv("GOOGLE_CLIENT_ID", madeUpGoogleClient.id);
  vi.stubEnv("GOOGLE_CLIENT_SECRET", madeUpGoogleClient.secret);
  const paths = {
    start: "/api/login/google",
    callback: "/api/login/google/callback",
  };
  return { request, paths };
};

export const signInWithGoogle = (app: TestApp, run: GoogleSignIn): Promise<GoogleRun> =>
  signInThrough(browserOf(app), run);
