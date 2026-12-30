// A send from its order to its end (ADR-0062 §3 and §4, RF-CR-03, RF-CR-08, RF-CR-10), against an invented Gmail that answers, refuses, is late, cuts, and says
// the permission is no longer good.
import { describe, expect, it, vi } from "vitest";
import {
  fakeGmail,
  madeUpAccess,
  mailBench,
  noAnswer,
  noteOrder,
  readMessage,
  type GmailAnswers,
} from "./mailerFixtures";
import { sendMail } from "./sendMail";

const googleError = (status: number, error: unknown) => () => Response.json({ error }, { status });

describe("a mail that goes out", () => {
  it("RF-CR-03 RF-CR-08 RF-CR-10: Google takes it, whole, and it is kept as sent, without its text", async () => {
    const gmail = fakeGmail();
    const { sender } = await mailBench(gmail);
    const answer = await sendMail(sender, noteOrder());
    expect(answer).toMatchObject({
      mail: { state: "sent", failure: null, to: "usuario1@ejemplo.com", subject: "Nota: Año nuevo" },
    });
    expect(gmail.asked).toEqual([
      "https://oauth2.googleapis.com/token",
      "https://gmail.googleapis.com/upload/gmail/v1/users/me/messages/send?uploadType=media",
    ]);
    expect(Object.fromEntries(new URLSearchParams(gmail.tokenBodies[0]))).toMatchObject({
      grant_type: "refresh_token",
      refresh_token: "refresco-de-prueba",
    });
    const { headers, parts } = readMessage(String(gmail.messages[0]));
    expect(headers).toMatchObject({ To: "usuario1@ejemplo.com", Subject: "Nota: Año nuevo" });
    expect(parts[2]?.body.toString()).toBe("%PDF-1.7 é");
    const [row] = await sender.db.selectFrom("mail").selectAll().execute();
    expect(row).toMatchObject({
      asked_by: "user-ana",
      attachment_name: "Nota de prueba.pdf",
      use_id: "note",
    });
    expect(JSON.stringify(row)).not.toContain("Te mandamos");
  });

  it("ADR-0062 §3: the token goes only to Gmail, in its header, and no redirect is followed", async () => {
    const gmail = fakeGmail();
    const fetcher = vi.fn(gmail.fetch);
    const { sender } = await mailBench({ ...gmail, fetch: fetcher });
    await sendMail(sender, noteOrder());
    expect(fetcher.mock.calls.map(([, init]) => init?.redirect)).toEqual(["error", "error"]);
    expect(new Headers(fetcher.mock.calls[1]?.[1]?.headers).get("Authorization")).toBe(
      `Bearer ${madeUpAccess}`,
    );
  });
});

describe("a mail that does not", () => {
  const cases: [string, GmailAnswers, object][] = [
    ["the permission is no longer good", { token: googleError(400, "invalid_grant") }, { failure: "cut" }],
    ["the project's keys are not good", { token: googleError(401, "invalid_client") }, { failure: "client" }],
    ["Google gives no token", { token: () => Response.json({}) }, { failure: "refused" }],
    [
      "Google cannot give a token now",
      { token: () => new Response("", { status: 503 }) },
      { failure: "unreachable" },
    ],
    ["Google asks for a pause", { token: googleError(429, "slow_down") }, { failure: "unreachable" }],
    ["there is no network", { token: noAnswer }, { failure: "unreachable" }],
    [
      "the Gmail API is off",
      {
        send: googleError(403, { errors: [{ reason: "accessNotConfigured" }], status: "PERMISSION_DENIED" }),
      },
      { failure: "apiOff" },
    ],
    [
      "the Gmail API is off, said the new way",
      { send: googleError(403, { status: "PERMISSION_DENIED", details: [{ reason: "SERVICE_DISABLED" }] }) },
      { failure: "apiOff" },
    ],
    [
      "the mailbox sent too many",
      { send: googleError(429, { status: "RESOURCE_EXHAUSTED" }) },
      { failure: "limit" },
    ],
    [
      "the mailbox sent too many, said with a 403",
      { send: googleError(403, { errors: [{ reason: "userRateLimitExceeded" }] }) },
      { failure: "limit" },
    ],
    [
      "Google refuses it",
      { send: googleError(400, { errors: [{ reason: "badRequest" }] }) },
      { failure: "refused" },
    ],
    [
      "Google refuses it without a word",
      { send: () => new Response("no", { status: 400 }) },
      { failure: "refused" },
    ],
  ];
  it.each(cases)(
    "RF-CR-08: %s: failed, with why and nothing of Google's answer",
    async (_, answers, expected) => {
      const { sender } = await mailBench(fakeGmail(answers));
      expect(await sendMail(sender, noteOrder())).toMatchObject({ mail: { state: "failed", ...expected } });
    },
  );

  it.each([
    ["the answer is lost", noAnswer],
    ["Google fails", () => new Response("", { status: 500 })],
    ["Google gave up waiting", () => new Response("", { status: 408 })],
  ])("RF-CR-08: %s once handed over: nobody knows, and it is not tried again", async (_, send) => {
    const gmail = fakeGmail({ send });
    const { sender } = await mailBench(gmail);
    expect(await sendMail(sender, noteOrder())).toMatchObject({ mail: { state: "unknown", failure: null } });
    expect(gmail.messages).toHaveLength(1);
  });

  it("ADR-0062 §3: Google taking too long ends as unknown", async () => {
    const gmail = fakeGmail();
    const slow: typeof fetch = (input, init) =>
      String(input).includes("/token")
        ? gmail.fetch(input, init)
        : new Promise((_, reject) =>
            init?.signal?.addEventListener("abort", () => reject(init.signal?.reason)),
          );
    const limits = { mailsPerDay: 3, seconds: 0.05, attachmentBytes: 100 };
    const { sender } = await mailBench(gmail, { fetch: slow, limits });
    expect(await sendMail(sender, noteOrder())).toMatchObject({ mail: { state: "unknown" } });
  });
});
