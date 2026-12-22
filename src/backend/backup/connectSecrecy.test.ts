// RF-CF-08, ADR-0049 §3, ADR-0047 §9 (plan C8): connecting, refusing another account and disconnecting never put a
// token nor a Google account's email in a log or an answer; Google's address does not name the owner's account.
import type * as SecretFiles from "@backend/app/secretFiles";
import { afterEach, expect, it, vi } from "vitest";
import { connectTestApp } from "./connectTestApp";
import { connectThroughGoogle, ownerEmail } from "./driveConnectFixtures";
import { fakeAccessToken, fakeRefreshToken } from "./drive/driveFixtures";

vi.mock("@backend/app/secretFiles", async (importOriginal) => ({
  ...(await importOriginal<typeof SecretFiles>()),
  secretsDirOf: (filesDir: string) => `${filesDir}/secrets`,
}));

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

const answerText = async (response: Response): Promise<string> =>
  `${response.headers.get("Location") ?? ""} ${await response.text()}`;

it("RF-CF-08, ADR-0049 §3: no token nor account reaches a log, an answer nor Google's address", async () => {
  const logged = (["log", "info", "warn", "error", "debug"] as const).map((level) =>
    vi.spyOn(console, level),
  );
  const other = "usuario2@ejemplo.com";
  const refused = await connectTestApp({ email: other });
  const refusedRun = await connectThroughGoogle(refused.test, refused.google);
  const owner = await connectTestApp();
  const ownerRun = await connectThroughGoogle(owner.test, owner.google);
  const disconnected = await owner.test.request("/api/backup/drive/disconnect", { method: "POST" });
  const answers = await Promise.all(
    [refusedRun.start, refusedRun.callback, ownerRun.start, ownerRun.callback, disconnected].map(answerText),
  );
  const seen = [...answers, ...logged.flatMap((spy) => spy.mock.calls.map((call) => call.join(" ")))].join(
    "\n",
  );
  for (const secret of [fakeRefreshToken, fakeAccessToken, ownerEmail, other])
    expect(seen).not.toContain(secret);
  expect(ownerRun.consent.searchParams.has("login_hint")).toBe(false);
});
