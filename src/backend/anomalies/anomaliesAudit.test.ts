// What Anomalías leaves in the audit (RF-AU-05, RF-AU-10, RF-AU-14, ADR-0050 §1 and §8): an anomaly marked reviewed,
// the review before and after (its comment only as changed: free text), and each one-tap way as its own type with
// the products it changed; asking for the new parser of a sheet. The anomaly is named by its id, never by what it is
// about, which may be a supplier.
import { afterEach, describe, expect, it, vi } from "vitest";
import { entriesOf } from "@backend/app/auditLogFixtures";
import { saveIssuesRepo } from "@backend/app/issuesRepoFixtures";
import { postJson } from "@backend/app/postJson";
import { seededApp } from "@backend/app/seededApp";
import type { TestApp } from "@backend/app/testApp";
import { addAnomaly, addPendingSheet, addProvisional, ids } from "./anomaliesFixtures";

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

const resolve = (app: TestApp, body: unknown): Promise<Response> =>
  app.request("/api/anomalies/resolve", postJson(body));
const counted = { productId: ids.contactCement, stockMilli: 9000, countedMilli: 7000 };
const lastEntry = async (app: TestApp) => (await entriesOf(app.db)).at(-1);

describe("Anomalías in the audit", () => {
  it("RF-AU-05, RF-AU-14: «Quedarse con lo contado» marks it reviewed: the review, the comment only as changed", async () => {
    const app = await seededApp();
    const id = await addAnomaly(app, { type: "countDifference", subject: "Cemento", data: counted });
    await resolve(app, { id, way: "main", comment: "" });
    expect(await lastEntry(app)).toMatchObject({
      type: "anomalies.reviewed",
      group: "Anomalías",
      changes: [
        {
          table: "anomaly",
          key: { id },
          kind: "update",
          fields: {
            reviewed_at: [null, "2026-12-16T15:00:00.000Z"],
            reviewed_by: [null, app.userId],
            review_comment: { changed: true },
          },
        },
      ],
      targets: [{ kind: "anomaly", id, name: null }],
    });
  });

  it("RF-AU-10: «Marcar revisada» without its comment is rejected", async () => {
    const app = await seededApp();
    const id = await addAnomaly(app, {
      type: "cashDifference",
      subject: "Venta",
      data: { day: "2026-12-16", expectedCents: 100000, countedCents: 98000 },
    });
    expect((await resolve(app, { id, way: "main", comment: "" })).status).toBe(400);
    expect(await lastEntry(app)).toMatchObject({
      outcome: "rejected",
      outcomeCode: "comment_required",
      changes: [],
    });
  });

  it("RF-AU-05: «Volver a contar» is its own type, with the product", async () => {
    const app = await seededApp();
    const id = await addAnomaly(app, { type: "countDifference", subject: "Cemento", data: counted });
    await resolve(app, { id, way: "other", comment: "" });
    expect(await lastEntry(app)).toMatchObject({
      type: "anomalies.recountAsked",
      targets: expect.arrayContaining([{ kind: "product", id: ids.contactCement, name: null }]),
    });
  });

  it("RF-AU-05: «Vincular con el sugerido» is its own type, with both products", async () => {
    const app = await seededApp();
    const productId = await addProvisional(app);
    const data = { productId, suggestedId: ids.screw, similarity: 92 };
    const id = await addAnomaly(app, { type: "provisionalProduct", subject: "Tarugo", data });
    await resolve(app, { id, way: "main", comment: "" });
    const entry = await lastEntry(app);
    expect(entry?.type).toBe("anomalies.provisionalLinked");
    expect(
      entry?.targets
        .filter(({ kind }) => kind === "product")
        .map(({ id: product }) => product)
        .sort(),
    ).toEqual([productId, ids.screw].sort());
  });

  it("RF-AU-05: «Usar el precio de la factura» is its own type, with the product", async () => {
    const app = await seededApp();
    const data = {
      ...{ supplier: "ERPA", orderCode: "P-0046", orderPrice: 8478.09, invoiceNumber: "A 0004-00018560" },
      ...{ invoicePrice: 8000, productId: ids.wrench },
    };
    const id = await addAnomaly(app, { type: "invoicePrice", subject: "Llave ajustable", data });
    expect((await resolve(app, { id, way: "main", comment: "" })).status).toBe(200);
    expect(await lastEntry(app)).toMatchObject({
      type: "anomalies.invoicePriceKept",
      targets: expect.arrayContaining([{ kind: "product", id: ids.wrench, name: null }]),
    });
  });

  it("RF-AU-05: «Descartar la planilla» and asking for its new parser", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ number: 12 }), { status: 201 })),
    );
    vi.stubEnv("GITHUB_ISSUES_TOKEN", "made-up-token");
    const app = await seededApp();
    await saveIssuesRepo(app.db);
    const { anomalyId } = await addPendingSheet(app);
    expect((await app.request("/api/anomalies/askParser", postJson({ id: anomalyId }))).status).toBe(200);
    await resolve(app, { id: anomalyId, way: "other", comment: "" });
    expect((await entriesOf(app.db)).map(({ type, outcome }) => [type, outcome])).toEqual([
      ["anomalies.parserAsked", "done"],
      ["anomalies.sheetDiscarded", "done"],
    ]);
  });
});
