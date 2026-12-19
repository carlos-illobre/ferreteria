// RF-GE-10, ADR-0034 §1: a fixed cost's receipt typed by hand from its photo while no AI is chosen is kept as an
// example with what was saved.
import { afterEach, describe, expect, it, vi } from "vitest";
import { testApp } from "@backend/app/testApp";
import { postJson } from "@backend/app/postJson";
import { noProviderChosen } from "@backend/reading/exampleFixtures";
import { keptAnswer } from "@backend/reading/keptAnswer";
import { webpPhoto } from "@backend/reading/testReading";

afterEach(() => {
  vi.stubEnv("AI_READER", "invented");
});

describe("a receipt typed from its photo", () => {
  it("RF-GE-10: the photo is not read, and saving keeps what was paid, its category, amount and day", async () => {
    noProviderChosen();
    const app = await testApp();
    const photo = { method: "POST", body: webpPhoto(4), headers: { "Content-Type": "image/webp" } };
    const read = (await (await app.request("/api/expenses/read", photo)).json()) as { readingId: string };
    const cost = { category: "Servicios", name: "Luz", paidOn: "2026-12-07", amount: 86400 };
    await app.request(
      "/api/expenses/add",
      postJson({
        ...cost,
        isRecurring: false,
        receiptName: "luz.jpg",
        reading: { readingId: read.readingId, isCorrected: false },
      }),
    );
    expect(await keptAnswer(app.db, read.readingId)).toEqual({
      name: "Luz",
      category: "Servicios",
      amount: 86400,
      paidOn: "2026-12-07",
    });
  });
});
