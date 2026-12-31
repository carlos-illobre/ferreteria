// RF-US-13: Privacidad's contact, without a session, from the public setting of Administración (ADR-0049 §4).
import { describe, expect, it } from "vitest";
import { chooseAi, freeLite, aiKeyMadeUp, haiku, paidLite } from "@backend/reading/aiFixtures";
import { testApp, type TestApp } from "@backend/app/testApp";

const contact = async (app: TestApp): Promise<unknown> => {
  const response = await app.request("/api/privacy/contact", { headers: { Cookie: "" } });
  expect(response.status).toBe(200);
  return response.json();
};

const keep = async (app: TestApp, value: string): Promise<void> => {
  await app.db
    .insertInto("public_setting")
    .values({ id: "contactEmail", value, updated_at: "2026-12-16T15:00:00.000Z" })
    .execute();
};

describe("Privacidad's contact (RF-US-13)", () => {
  it("RF-US-13: gives the email the database keeps, without a session", async () => {
    const app = await testApp();
    await keep(app, "consultas@ejemplo.com");
    expect(await contact(app)).toEqual({ email: "consultas@ejemplo.com", ai: null });
  });

  it("RF-US-13: one taken out is no contact", async () => {
    const app = await testApp();
    await keep(app, "");
    expect(await contact(app)).toEqual({ email: null, ai: null });
  });

  it("RF-US-13: with none loaded there is no contact", async () => {
    expect(await contact(await testApp())).toEqual({ email: null, ai: null });
  });

  it.each([
    [null, freeLite, null],
    [{ provider: "google", plan: "free" }, freeLite, aiKeyMadeUp],
    [{ provider: "google", plan: "paid" }, paidLite, aiKeyMadeUp],
    [{ provider: "anthropic", plan: "paid" }, haiku, aiKeyMadeUp],
  ])("RF-US-13 ADR-0034 §7: whether the photos go to an AI now: %j", async (ai, choice, key) => {
    const app = await testApp();
    await chooseAi(app, choice, key);
    expect(await contact(app)).toEqual({ email: null, ai });
  });
});
