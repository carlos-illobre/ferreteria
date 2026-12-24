// What Sugerencias leaves in the audit (RF-AU-05, RF-AU-10, RF-AU-14, ADR-0050 §1 and §8): a report sent and its
// state changed, with the report as its target; its message, free text that may name a customer, only as changed,
// and so the title of the screen it came from, which may be its name (S4 SRV-3).
import { describe, expect, it } from "vitest";
import { entriesOf } from "@backend/app/auditLogFixtures";
import { postJson } from "@backend/app/postJson";
import { testApp } from "@backend/app/testApp";
import type { Report } from "@shared/feedback/types";

const report = { kind: "error", message: "El total no cambió", from: "Vender", fromPath: "/sell", shots: [] };

describe("Sugerencias in the audit", () => {
  it("RF-AU-05, RF-AU-14: sending a report and changing its state; the message is not kept", async () => {
    const app = await testApp();
    const sent = (await (await app.request("/api/feedback/send", postJson(report))).json()) as Report;
    await app.request("/api/feedback/state", postJson({ reportId: sent.id, state: "done" }));
    const [send, state] = await entriesOf(app.db);
    expect(send).toMatchObject({
      type: "feedback.sent",
      group: "Sugerencias",
      reasons: [{ permission: "signedIn" }],
      changes: [
        {
          table: "feedback_report",
          key: { id: sent.id },
          kind: "insert",
          fields: {
            kind: [null, "error"],
            state: [null, "open"],
            message: { changed: true },
            from_title: { changed: true },
          },
        },
      ],
      targets: [{ kind: "feedback", id: sent.id, name: "Sugerencia" }],
    });
    expect(state).toMatchObject({
      type: "feedback.stateChanged",
      changes: [{ kind: "update", fields: { state: ["open", "done"] } }],
    });
  });

  it("S4 SRV-3, RF-AU-14: sent from a customer's or a supplier's screen, its title is not kept anywhere", async () => {
    const app = await testApp();
    const from = { from: "Cliente Inventado", fromPath: "/customer/c1" };
    await app.request("/api/feedback/send", postJson({ ...report, ...from }));
    expect(JSON.stringify(await entriesOf(app.db))).not.toContain("Inventado");
  });

  it("RF-AU-10: the state of a report that is not there is rejected", async () => {
    const app = await testApp();
    await app.request("/api/feedback/state", postJson({ reportId: "nope", state: "done" }));
    expect(await entriesOf(app.db)).toMatchObject([
      { type: "feedback.stateChanged", outcome: "rejected", outcomeCode: "report_not_found" },
    ]);
  });
});
