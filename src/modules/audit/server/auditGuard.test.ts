// The route guard (RF-AU-01, RF-AU-04, RF-AU-07, RF-AU-08, RF-AU-10, ADR-0050 §1 and §4): one entry per action, with
// who, where and why; what the handler refused, with its code; nothing without a person or when the host skips it;
// the summary of what the system changed; and a type or table the setup does not declare fails when declared.
import { Hono } from "hono";
import { describe, expect, it } from "vitest";
import { act, auditTestHost, writtenEntries } from "./auditFixtures";
import { Refusal } from "./auditHostFixtures";

const row = { id: "n1", title: "Shopping", author_id: null, views: 0, token: null };

describe("audit", () => {
  it("RF-AU-01, RF-AU-04, RF-AU-07: a done action is one entry with who, where and its type's group", async () => {
    const host = await auditTestHost();
    const headers = { device: "phone", "acted-at": "2026-12-22T11:59:00.000Z" };
    expect(await act(host, async () => undefined, { headers })).toBe(200);
    const [entry, ...others] = await writtenEntries(host.db);
    expect(others).toEqual([]);
    expect(entry).toMatchObject({
      id: "entry-1",
      seq: 1,
      at: "2026-12-22T12:00:00.000Z",
      user_id: "user-1",
      session_ref: "session-ref-1",
      device: "phone",
      ip: "addr-1",
      route: expect.stringMatching(/^POST \/act\/\d+$/),
      type: "notes.saved",
      type_group: "notes",
      device_at: "2026-12-22T11:59:00.000Z",
      reasons: [],
      outcome: "done",
      outcome_code: null,
      summary: null,
      changes: [],
      targets: [],
    });
  });

  it("RF-AU-10: what the handler refuses is rejected with its code, and the answer stays the handler's", async () => {
    const host = await auditTestHost();
    expect(
      await act(host, async () => {
        throw new Refusal(409, "note_changed");
      }),
    ).toBe(409);
    expect(await act(host, async (c) => c.text("Not this", 400))).toBe(400);
    expect(await act(host, async (c) => c.json({ message: "No code" }, 403))).toBe(403);
    const entries = await writtenEntries(host.db);
    expect(entries.map(({ outcome, outcome_code }) => [outcome, outcome_code])).toEqual([
      ["rejected", "note_changed"],
      ["rejected", null],
      ["rejected", null],
    ]);
  });

  it("RF-AU-10: a transaction committed before another fails keeps what it saved, with the error", async () => {
    const host = await auditTestHost();
    await act(host, async () => {
      await host.db.transaction().execute((trx) => trx.insertInto("note").values(row).execute());
      await host.db.transaction().execute(async (trx) => {
        await trx.updateTable("note").set({ title: "Lost" }).execute();
        throw new Refusal(409, "note_changed");
      });
    });
    const [entry] = await writtenEntries(host.db);
    expect(entry).toMatchObject({ outcome: "rejected", outcome_code: "note_changed" });
    expect(entry?.changes.map(({ kind }) => kind)).toEqual(["insert"]);
  });

  it("RF-AU-02, ADR-0050 §4: without a person, or an ending the host skips, nothing is written", async () => {
    const host = await auditTestHost();
    await act(host, () => host.db.insertInto("note").values(row).execute(), { user: null });
    await act(host, async (c) => c.json({ code: "signed_out" }, 401));
    expect(await writtenEntries(host.db)).toEqual([]);
    expect(await host.db.selectFrom("note").select("id").execute()).toEqual([{ id: "n1" }]);
  });

  it("ADR-0050 §1: auditSummary adds counts and targets, and may change the type", async () => {
    const host = await auditTestHost();
    await act(host, async () => {
      await host.db.insertInto("note").values(row).execute();
      host.kit.auditSummary({ counts: { lines: 2 }, targets: [{ kind: "author", id: "a1", name: null }] });
      host.kit.auditSummary({
        type: "notes.imported",
        counts: { lines: 3, pages: 1 },
        targets: [{ kind: "note", id: "n1", name: "Other name" }],
      });
      host.kit.auditSummary({});
    });
    const [entry] = await writtenEntries(host.db);
    expect(entry).toMatchObject({
      type: "notes.imported",
      type_group: "notes",
      summary: { counts: { lines: 5, pages: 1 } },
      targets: [
        { kind: "author", id: "a1", name: null },
        { kind: "note", id: "n1", name: "Shopping" },
      ],
    });
  });

  it("RF-AU-10: auditSummary's rejected makes an answer that is no error rejected, with that code", async () => {
    const host = await auditTestHost();
    expect(
      await act(host, async (c) => {
        host.kit.auditSummary({ rejected: "cancelled" });
        host.kit.auditSummary({ counts: { lines: 1 } });
        return c.redirect("/back");
      }),
    ).toBe(302);
    expect(await act(host, async () => undefined)).toBe(200);
    const entries = await writtenEntries(host.db);
    expect(entries.map(({ outcome, outcome_code }) => [outcome, outcome_code])).toEqual([
      ["rejected", "cancelled"],
      ["done", null],
    ]);
  });

  it("RF-AU-20: auditSummary with an undeclared type fails the action", async () => {
    const host = await auditTestHost();
    expect(await act(host, async () => host.kit.auditSummary({ type: "notes.unknown" }))).toBe(500);
  });

  it("ADR-0050 §1: outside an action, auditSummary throws with strict and does nothing without it", async () => {
    const strict = await auditTestHost();
    expect(() => strict.kit.auditSummary({ counts: { lines: 1 } })).toThrow(/outside a route/);
    const real = await auditTestHost({ strict: false });
    expect(() => real.kit.auditSummary({ counts: { lines: 1 } })).not.toThrow();
  });

  it("RF-AU-08: the permissions noted during the action are its reasons, once each and in order", async () => {
    const host = await auditTestHost();
    host.kit.notePermission("outside.action");
    await act(host, async () => {
      host.kit.notePermission("notes.edit");
      host.kit.notePermission("notes.view");
      host.kit.notePermission("notes.edit");
    });
    const [entry] = await writtenEntries(host.db);
    expect(entry?.reasons).toEqual([
      { permission: "notes.edit", name: "notes.edit", grantedBy: [], confirmation: null },
      { permission: "notes.view", name: "notes.view", grantedBy: [], confirmation: null },
    ]);
  });

  it("RF-AU-20: a route naming an undeclared type or table throws when declared", async () => {
    const { kit } = await auditTestHost();
    expect(() => kit.audit("notes.unknown")).toThrow(/unknown type notes.unknown/);
    expect(() => kit.audit("notes.saved", { edits: ["note", "secret_table"] })).toThrow(
      /undeclared table secret_table/,
    );
  });

  it("ADR-0050 §1: isAuditGuard tells the guard from any other handler, for the host's route test", async () => {
    const { kit } = await auditTestHost();
    const handler = kit.audit("notes.saved");
    new Hono().post("/x", handler);
    expect(kit.isAuditGuard(handler)).toBe(true);
    expect(kit.isAuditGuard(() => undefined)).toBe(false);
    expect(kit.isAuditGuard("notes.saved")).toBe(false);
  });
});
