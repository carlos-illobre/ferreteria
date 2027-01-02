// GET /api/anomalies/sample/:id against the real server (CU-03, RF-LP-02, RNF-31, ADR-0025 §3): without the token or
// with GitHub down, the anomaly offers the sample to download: the issue's very text, with no real data, and the
// sheet stays pending.
import { afterEach, describe, expect, it, vi } from "vitest";
import { holdOnly } from "@backend/app/permissionFixtures";
import { saveIssuesRepo } from "@backend/app/issuesRepoFixtures";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import type { ParserSample } from "@shared/anomalies/types";
import { addAnomaly, addPendingSheet } from "./anomaliesFixtures";

// A supplier's sheet with its contact data: none of it may leave the server.
const realSheet = [
  "Bulonera Los Tilos S.R.L.;;",
  "Vendedor: Juana Pérez;Tel. 011 4567-8910;ventas@buloneralostilos.com.ar",
  "CUIT 30-71234567-9;;",
  "Código;Descripción;Precio",
  "BL-1;Bulón 1/4 x 2;1.234,50",
  "BL-2;Tuerca 1/4;98,10",
  "",
].join("\n");
const realData = ["Los Tilos", "Juana", "Pérez", "4567-8910", "buloneralostilos", "71234567", "1.234,50"];

const sample = (app: TestApp, id: string): Promise<Response> => app.request(`/api/anomalies/sample/${id}`);
const textOf = async (response: Response): Promise<string> => ((await response.json()) as ParserSample).text;
const ask = (app: TestApp, id: string): Promise<Response> =>
  app.request("/api/anomalies/askParser", postJson({ id }));
const sheetOf = ({ db }: TestApp, id: string) =>
  db
    .selectFrom("supplier_sheet")
    .select(["state", "parser_requested_at", "parser_request_state", "parser_issue_number"])
    .where("id", "=", id)
    .executeTakeFirstOrThrow();
const github = (fetcher: typeof fetch): void => {
  vi.stubGlobal("fetch", fetcher);
  vi.stubEnv("GITHUB_ISSUES_TOKEN", "made-up-token");
};

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

// Each test reads its sheets as the server does, each in a process of its own (readBook, RNF-30): slower than the
// default 5 s under a loaded machine.
describe("the sample without the automatic request (RNF-31)", { timeout: 20_000 }, () => {
  it("RF-LP-02: without the token, asking fails and the sample is downloaded; the sheet stays pending", async () => {
    vi.stubEnv("GITHUB_ISSUES_TOKEN", "");
    const app = await seededApp();
    const { anomalyId, sheetId } = await addPendingSheet(app, realSheet);
    expect((await ask(app, anomalyId)).status).toBe(503);
    const response = await sample(app, anomalyId);
    expect(response.status).toBe(200);
    const text = await textOf(response);
    expect(text).toContain("src/backend/lists/recipe/recipeTypes.ts");
    expect(text).toContain('["Código","Descripción","Precio"]');
    expect(text).toContain('"Bulón 1/4 x 2"');
    for (const real of realData) expect(text).not.toContain(real);
    expect(await sheetOf(app, sheetId)).toEqual({
      state: "pending",
      parser_requested_at: null,
      parser_request_state: null,
      parser_issue_number: null,
    });
  });

  it("RF-LP-02: with GitHub down, asking fails (502) and the sample is the text the issue would carry", async () => {
    vi.spyOn(Math, "random").mockReturnValue(0.42);
    const app = await seededApp();
    const { anomalyId, sheetId } = await addPendingSheet(app, realSheet);
    const opened = vi.fn<typeof fetch>(
      async () => new Response(JSON.stringify({ number: 12 }), { status: 201 }),
    );
    await saveIssuesRepo(app.db);
    github(opened);
    await ask(app, anomalyId);
    const issue = JSON.parse(String(opened.mock.calls[0]?.[1]?.body)) as { body: string };
    await app.db
      .updateTable("supplier_sheet")
      .set({ parser_request_state: null, parser_requested_at: null, parser_issue_number: null })
      .where("id", "=", sheetId)
      .execute();
    github(vi.fn<typeof fetch>(async () => Promise.reject(new TypeError("fetch failed"))));
    const failed = await ask(app, anomalyId);
    expect([failed.status, ((await failed.json()) as { code: string }).code]).toEqual([
      502,
      "parser_request_failed",
    ]);
    expect(await textOf(await sample(app, anomalyId))).toBe(issue.body);
    expect((await sheetOf(app, sheetId)).parser_request_state).toBeNull();
  });

  it("CU-03: another anomaly answers 404 and a sheet imported meanwhile 409", async () => {
    const app = await seededApp();
    const other = await addAnomaly(app, {
      type: "cashDifference",
      subject: "Venta",
      data: { day: "2026-12-16", expectedCents: 100000, countedCents: 98000 },
    });
    const { anomalyId, sheetId } = await addPendingSheet(app);
    await app.db.updateTable("supplier_sheet").set({ state: "current" }).where("id", "=", sheetId).execute();
    expect([(await sample(app, other)).status, (await sample(app, anomalyId)).status]).toEqual([404, 409]);
  });

  it("RF-US-19: only seeing Anomalías is not enough: the sample asks for resolving them", async () => {
    const app = await seededApp();
    const { anomalyId } = await addPendingSheet(app);
    await holdOnly(app, ["anomalies.view"]);
    expect((await sample(app, anomalyId)).status).toBe(403);
    await holdOnly(app, ["anomalies.view", "anomalies.resolve"]);
    expect((await sample(app, anomalyId)).status).toBe(200);
  });
});
