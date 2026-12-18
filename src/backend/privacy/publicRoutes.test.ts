// RF-US-13: Privacidad's contact, without a session, from the server's env.
import { afterEach, describe, expect, it, vi } from "vitest";
import { testApp } from "@backend/app/testApp";

const contact = async (): Promise<unknown> => {
  const { request } = await testApp();
  const response = await request("/api/privacy/contact", { headers: { Cookie: "" } });
  expect(response.status).toBe(200);
  return response.json();
};

describe("Privacidad's contact (RF-US-13)", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("RF-US-13: gives the server's CONTACT_EMAIL without a session", async () => {
    vi.stubEnv("CONTACT_EMAIL", " consultas@ejemplo.com ");
    expect(await contact()).toEqual({ email: "consultas@ejemplo.com" });
  });

  it.each([[""], ["  "]])("RF-US-13: an empty CONTACT_EMAIL (%j) is no contact", async (value) => {
    vi.stubEnv("CONTACT_EMAIL", value);
    expect(await contact()).toEqual({ email: null });
  });

  it("RF-US-13: without CONTACT_EMAIL there is no contact", async () => {
    vi.stubEnv("CONTACT_EMAIL", undefined);
    expect(await contact()).toEqual({ email: null });
  });
});
