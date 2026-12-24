// POST /api/anomalies/askParser against the real server, GitHub replaced by an invented fetch (CU-03, RF-AN-02,
// RF-LP-02, ADR-0025 §3–4, ADR-0028 §6).
import { afterEach, describe, expect, it, vi } from "vitest";
import { confirmedNow } from "@backend/app/confirmFixtures";
import { saveIssuesRepo } from "@backend/app/issuesRepoFixtures";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import { addAnomaly, addPendingSheet, addStoredAnomaly } from "./anomaliesFixtures";

const ask = (app: TestApp, id: string, headers: Record<string, string> = {}): Promise<Response> =>
  app.request("/api/anomalies/askParser", postJson({ id }, headers));
const sheetOf = ({ db }: TestApp, id: string) =>
  db
    .selectFrom("supplier_sheet")
    .select(["state", "parser_requested_at", "parser_request_state", "parser_issue_number"])
    .where("id", "=", id)
    .executeTakeFirstOrThrow();

const github = (status = 201) => {
  const fetcher = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ number: 12 }), { status }));
  vi.stubGlobal("fetch", fetcher);
  vi.stubEnv("GITHUB_ISSUES_TOKEN", "made-up-token");
  return fetcher;
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

// Each test reads its sheets as the server does, each in a process of its own (readBook, RNF-30): slower than the
// default 5 s under a loaded machine.
describe("asking for a new parser", { timeout: 20_000 }, () => {
  it("RF-LP-02: it opens the issue with the anonymised sample; the anomaly stays open and says the day", async () => {
    const fetcher = github();
    const app = await seededApp();
    await saveIssuesRepo(app.db);
    const { anomalyId, sheetId } = await addPendingSheet(app);
    const response = await ask(app, anomalyId);
    expect(await response.json()).toEqual({ request: { on: "16/12", state: "waiting" } });
    const issue = JSON.parse(String(fetcher.mock.calls[0]?.[1]?.body)) as { title: string; body: string };
    expect(issue.title).toBe("Lector nuevo: lista-precios-dic.csv");
    expect(issue.body).toContain('["Código","Descripción","Precio"]');
    expect(issue.body).toContain('"Tarugo 8 mm"');
    expect(issue.body).not.toContain("1.234,50");
    expect(await sheetOf(app, sheetId)).toEqual({
      state: "pending",
      parser_requested_at: "2026-12-16T15:00:00.000Z",
      parser_request_state: "waiting",
      parser_issue_number: 12,
    });
    const anomaly = await app.db.selectFrom("anomaly").select("reviewed_at").executeTakeFirstOrThrow();
    expect(anomaly.reviewed_at).toBeNull();
  });

  it("RF-AN-02: without the token it fails at once (503) and nothing changes", async () => {
    vi.stubEnv("GITHUB_ISSUES_TOKEN", "");
    const app = await seededApp();
    await saveIssuesRepo(app.db);
    const { anomalyId, sheetId } = await addPendingSheet(app);
    const response = await ask(app, anomalyId);
    expect([response.status, ((await response.json()) as { code: string }).code]).toEqual([
      503,
      "parser_request_not_configured",
    ]);
    expect((await sheetOf(app, sheetId)).parser_request_state).toBeNull();
  });

  it("RF-GE-02: GitHub refusing it answers 502 and the sheet is not marked asked", async () => {
    github(500);
    const app = await seededApp();
    await saveIssuesRepo(app.db);
    const { anomalyId, sheetId } = await addPendingSheet(app);
    expect((await ask(app, anomalyId)).status).toBe(502);
    expect((await sheetOf(app, sheetId)).parser_request_state).toBeNull();
  });

  it("CU-03: another type, a reviewed one or bad data answer 404; a sheet imported meanwhile, 409; no id, 400", async () => {
    github();
    const app = await seededApp();
    await saveIssuesRepo(app.db);
    const cash = { day: "2026-12-16", expectedCents: 100000, countedCents: 98000 };
    const other = await addAnomaly(app, { type: "cashDifference", subject: "Venta", data: cash });
    const plain = await addStoredAnomaly(app, { type: "sheetWithoutParser", subject: "Algo", data: null });
    const { anomalyId, sheetId } = await addPendingSheet(app);
    await app.db.updateTable("supplier_sheet").set({ state: "current" }).where("id", "=", sheetId).execute();
    const statuses = await Promise.all(
      [other, plain, anomalyId, ""].map(async (id) => (await ask(app, id)).status),
    );
    expect(statuses).toEqual([404, 404, 409, 400]);
  });

  it("RF-LP-02 ADR-0049 §3: with the token loaded from the secrets screen (no env), the issue is opened with it", async () => {
    const fetcher = vi.fn<typeof fetch>(async (_, init) => {
      if (init?.method !== "POST") return new Response(JSON.stringify({ has_issues: true }), { status: 200 });
      return init.body === "{}"
        ? new Response('{"errors":[{"code":"missing_field","field":"title"}]}', { status: 422 })
        : new Response('{"number":12}', { status: 201 });
    });
    vi.stubGlobal("fetch", fetcher);
    const app = await seededApp();
    await saveIssuesRepo(app.db);
    await confirmedNow(app);
    const token = { secret: "githubIssuesToken", value: "github_pat_inventado1234" };
    expect((await app.request("/api/secrets/save", postJson(token))).status).toBe(200);
    const { anomalyId } = await addPendingSheet(app);
    expect((await ask(app, anomalyId)).status).toBe(200);
    const opened = fetcher.mock.calls.at(-1)?.[1];
    expect(new Headers(opened?.headers).get("Authorization")).toBe("Bearer github_pat_inventado1234");
  });

  it("ADR-0028 §6: sent again with the same Idempotency-Key, the issue is opened once", async () => {
    const fetcher = github();
    const app = await seededApp();
    await saveIssuesRepo(app.db);
    const { anomalyId } = await addPendingSheet(app);
    await ask(app, anomalyId, { "Idempotency-Key": "ask-once" });
    const again = await ask(app, anomalyId, { "Idempotency-Key": "ask-once" });
    expect([again.status, fetcher.mock.calls.length]).toEqual([200, 1]);
  });
});
