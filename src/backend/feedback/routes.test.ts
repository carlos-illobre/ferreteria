// Sugerencias against the real server (ADR-0046): send a report with its captures, list it, change its state
// (CU-17, RF-EM-01..03; ADR-0038, ADR-0043 §5).
import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { testApp, type TestApp } from "@backend/app/testApp";
import type { Report } from "@shared/feedback/types";

const webp = (size = 64): Uint8Array => {
  const file = new Uint8Array(size);
  file.set([..."RIFF"].map((char) => char.charCodeAt(0)));
  file.set(
    [..."WEBP"].map((char) => char.charCodeAt(0)),
    8,
  );
  return file;
};
const hashOf = (file: Uint8Array): string => createHash("sha256").update(file).digest("hex");
const post = (body: unknown, headers: Record<string, string> = {}): RequestInit => ({
  method: "POST",
  body: JSON.stringify(body),
  headers: { "Content-Type": "application/json", ...headers },
});
const report = {
  kind: "error",
  message: "  El total no cambió al cobrar con Mercado Pago  ",
  from: "Vender",
  fromPath: "/sell",
  shots: [],
};
const uploadShot = async ({ request }: TestApp, file = webp()): Promise<string> => {
  const response = await request("/api/feedback/shot", {
    method: "POST",
    body: file,
    headers: { "Content-Type": "image/webp" },
  });
  return ((await response.json()) as { file: string }).file;
};
const listed = async ({ request }: TestApp): Promise<Report[]> =>
  (await request("/api/feedback/feedback")).json() as Promise<Report[]>;

describe("sending a report", () => {
  it("RF-EM-01: saves who, when and from which screen, Pending, with its capture", async () => {
    const app = await testApp();
    const file = await uploadShot(app);
    const shots = [{ name: "Vender", file }];
    const response = await app.request("/api/feedback/send", post({ ...report, shots }));
    const sent = (await response.json()) as Report;
    expect(sent).toMatchObject({
      kind: "error",
      state: "open",
      message: "El total no cambió al cobrar con Mercado Pago",
      from: "Vender",
      fromPath: "/sell",
      who: "user@example.com",
      when: "Hoy, 12:00",
      shots: [{ name: "Vender", url: `/api/files/${file}` }],
    });
    expect(await listed(app)).toEqual([sent]);
    expect((await app.request(`/api/files/${file}`)).headers.get("Content-Type")).toBe("image/webp");
  });

  it("RF-EM-01: the captures are optional; a report from the menu has no screen path", async () => {
    const app = await testApp();
    await app.request(
      "/api/feedback/send",
      post({ ...report, kind: "idea", from: "Sugerencias", fromPath: null }),
    );
    expect(await listed(app)).toMatchObject([{ kind: "idea", fromPath: null, shots: [] }]);
  });

  it("CU-17: the list comes newest first", async () => {
    const app = await testApp();
    await app.request("/api/feedback/send", post({ ...report, message: "Primero" }));
    app.setNow("2026-12-16T16:30:00.000Z");
    await app.request("/api/feedback/send", post({ ...report, message: "Después" }));
    expect((await listed(app)).map(({ message, when }) => [message, when])).toEqual([
      ["Después", "Hoy, 13:30"],
      ["Primero", "Hoy, 12:00"],
    ]);
  });

  it.each([
    ["an empty message (CU-17: the message is required)", { ...report, message: "   " }],
    ["an unknown kind", { ...report, kind: "complaint" }],
    ["a capture that was not uploaded as a WebP", { ...report, shots: [{ name: "Vender", file: "x.png" }] }],
  ])("RF-EM-01: %s is rejected with 400 and nothing is saved", async (_, body) => {
    const app = await testApp();
    const response = await app.request("/api/feedback/send", post(body));
    expect(response.status).toBe(400);
    expect(((await response.json()) as { code: string }).code).toBe("invalid_body");
    expect(await listed(app)).toEqual([]);
  });

  it("ADR-0028 §6: sent twice with the same Idempotency-Key, it is saved once", async () => {
    const app = await testApp();
    const key = { "Idempotency-Key": "the-same-try" };
    const first = await (await app.request("/api/feedback/send", post(report, key))).json();
    const again = await (await app.request("/api/feedback/send", post(report, key))).json();
    expect(again).toEqual(first);
    expect(await listed(app)).toHaveLength(1);
  });
});

describe("uploading a capture (ADR-0038 §2, ADR-0043 §5)", () => {
  it("ADR-0043 §5: only a WebP is accepted", async () => {
    const { request } = await testApp();
    const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const response = await request("/api/feedback/shot", {
      method: "POST",
      body: png,
      headers: { "Content-Type": "image/webp" },
    });
    expect(response.status).toBe(415);
  });

  it("ADR-0043 §5: a capture over 100 KB goes in with session and is cut without it", async () => {
    const app = await testApp();
    const big = webp(300 * 1024);
    expect(await uploadShot(app, big)).toBe(`${hashOf(big)}.webp`);
    const response = await app.request("/api/feedback/shot", {
      method: "POST",
      body: big,
      headers: { "Content-Type": "image/webp", Cookie: "" },
    });
    expect(response.status).toBe(413);
  });
});

describe("changing a report's state", () => {
  const sendOne = async (app: TestApp): Promise<string> =>
    ((await (await app.request("/api/feedback/send", post(report))).json()) as Report).id;

  it.each(["done", "gone", "open"] as const)("RF-EM-03: anyone moves a report to %s", async (state) => {
    const app = await testApp();
    const reportId = await sendOne(app);
    const response = await app.request("/api/feedback/state", post({ reportId, state }));
    expect(await response.json()).toEqual({ reportId, state });
    expect(await listed(app)).toMatchObject([{ id: reportId, state }]);
  });

  it("RF-EM-03: a report that does not exist answers 404", async () => {
    const { request } = await testApp();
    const response = await request("/api/feedback/state", post({ reportId: "nope", state: "done" }));
    expect(response.status).toBe(404);
  });

  it("RF-EM-03: a state that is not Pending, Done or Discarded is rejected with 400", async () => {
    const app = await testApp();
    const reportId = await sendOne(app);
    const response = await app.request("/api/feedback/state", post({ reportId, state: "closed" }));
    expect(response.status).toBe(400);
    expect(await listed(app)).toMatchObject([{ state: "open" }]);
  });

  it("ADR-0028 §6: repeated with the same Idempotency-Key, the first answer comes back", async () => {
    const app = await testApp();
    const reportId = await sendOne(app);
    const key = { "Idempotency-Key": "mark-done" };
    await app.request("/api/feedback/state", post({ reportId, state: "done" }, key));
    await app.request("/api/feedback/state", post({ reportId, state: "open" }));
    const again = await app.request("/api/feedback/state", post({ reportId, state: "done" }, key));
    expect(await again.json()).toEqual({ reportId, state: "done" });
    expect(await listed(app)).toMatchObject([{ state: "open" }]);
  });
});
