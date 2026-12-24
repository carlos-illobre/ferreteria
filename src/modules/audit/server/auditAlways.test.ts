// No action without its entry (S4 SRV-1, ADR-0050 §4): what changed something is always written, and why is read before
// the action, which does not run without it.
import { Hono } from "hono";
import { expect, it, vi } from "vitest";
import { act, auditTestHost, writtenEntries } from "./auditFixtures";
import { Refusal } from "./auditHostFixtures";

const row = { id: "n1", title: "Shopping", author_id: null, views: 0, token: null };

it("S4 SRV-1: what changed something is written even with an ending the host skips", async () => {
  const host = await auditTestHost({ skip: () => true });
  const status = await act(host, async () => {
    await host.db.insertInto("note").values(row).execute();
    throw new Refusal(403, "no_permission");
  });
  expect(status).toBe(403);
  const [entry] = await writtenEntries(host.db);
  expect(entry).toMatchObject({ outcome: "rejected", outcome_code: "no_permission" });
  expect(entry?.changes).toHaveLength(1);
});

it("S4 SRV-1: when why cannot be read, the action does not run", async () => {
  const host = await auditTestHost({
    reasonsOf: async () => Promise.reject(new Error("database is locked")),
  });
  const work = vi.fn(async () => undefined);
  expect(await act(host, work)).toBe(500);
  expect(work).not.toHaveBeenCalled();
});

it("ADR-0050 §1: isAuditGuard tells the guard from any other handler, for the host's route test", async () => {
  const { kit } = await auditTestHost();
  const handler = kit.audit("notes.saved");
  new Hono().post("/x", handler);
  expect(kit.isAuditGuard(handler)).toBe(true);
  expect(kit.isAuditGuard(() => undefined)).toBe(false);
  expect(kit.isAuditGuard("notes.saved")).toBe(false);
});
