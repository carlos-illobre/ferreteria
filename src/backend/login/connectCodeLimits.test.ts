// RF-US-06, ADR-0043 §5: who may ask for a code to connect a phone, and how many live at once.
import { expect, it } from "vitest";
import { postJson } from "@backend/app/postJson";
import { testApp } from "@backend/app/testApp";

const ask = (
  app: Awaited<ReturnType<typeof testApp>>,
  headers: Record<string, string> = {},
  path = "connect/code",
) => app.request(`/api/login/${path}`, postJson({}, { "X-Forwarded-For": "198.51.100.77", ...headers }));

it("RF-US-06: only with session and from the site", async () => {
  const app = await testApp();
  expect((await ask(app, { Cookie: "" })).status).toBe(401);
  expect((await ask(app, { Origin: "https://evil.example" })).status).toBe(403);
  expect((await ask(app, { Origin: "https://evil.example" }, "qr/connect")).status).toBe(403);
});

it("RF-US-06: its secret opens nothing unread, and the codes of a network are capped until they expire", async () => {
  const app = await testApp();
  const first = (await (await ask(app)).json()) as { secret: string };
  const entered = await app.request(
    "/api/login/qr/enter",
    postJson({ secret: first.secret }, { Cookie: "" }),
  );
  expect(entered.status).toBe(410);
  for (let count = 1; count < 10; count += 1) expect((await ask(app)).status).toBe(200);
  expect((await ask(app)).status).toBe(429);
  expect((await ask(app, { Cookie: "" }, "qr/new")).status).toBe(429);
  app.setNow("2026-12-16T15:01:01.000Z");
  expect((await ask(app)).status).toBe(200);
});
