// End-to-end tests (ADR-0046): a page signed in as the first invented user, with the browser's clock at the
// server's fixed time. The cookie is the one the sign-in would leave (ADR-0043 §4).
import type { Page } from "@playwright/test";
import { e2eNow, e2eToken } from "./e2eSession";

// The computer's session, or another one (the phone's).
export const signedIn = async (page: Page, path: string, token = e2eToken): Promise<void> => {
  await page.clock.setFixedTime(new Date(e2eNow));
  await page.context().addCookies([
    {
      name: "__Host-session",
      value: token,
      domain: "localhost",
      path: "/",
      secure: true,
      httpOnly: true,
      sameSite: "Lax",
    },
  ]);
  await page.goto(path);
};

// On the computer, once the page has asked for the last thing of its start, the person's shortcuts: a session closed before
// that would be found closed by that request, not by what the test does.
export const signedInAtRest = async (page: Page, path: string): Promise<void> => {
  const last = page.waitForResponse((response) => response.url().endsWith("/api/settings/shortcuts"));
  await signedIn(page, path);
  await (await last).finished();
};

// On the computer, once the person's shortcuts came and are the ones in use: the keyboard starts again with them, and the
// letters of an Alt already held would go.
export const keysInUse = async (page: Page): Promise<void> => {
  await page.waitForFunction(() => localStorage.getItem("/|ferrebress-shortcuts") !== null);
};
