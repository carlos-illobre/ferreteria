// What counts as an action and what happens when its entry cannot be written (S4 SRV-2, SRV-10, SRV-11, SRV-14, ADR-0050
// §4): changing nothing writes nothing; writing another table does count; too many without effect go to the host; and
// a failure to write never changes the answer.
import { describe, expect, it, vi } from "vitest";
import { act, auditTestHost, writtenEntries, type AuditTestHost } from "./auditFixtures";
import { Refusal, testTables } from "./auditHostFixtures";

const row = { id: "n1", title: "Shopping", author_id: null, views: 0, token: null };
const save = ({ db }: AuditTestHost) => db.insertInto("note").values(row).execute();
const refuse = async (): Promise<never> => {
  throw new Refusal(409, "note_changed");
};

describe("an action that changed nothing", () => {
  it("S4 SRV-14: saving what was there is no entry; one that says it is a step is", async () => {
    const host = await auditTestHost();
    await save(host);
    const same = () => host.db.updateTable("note").set({ title: "Shopping" }).execute();
    expect(await act(host, same)).toBe(200);
    expect(await writtenEntries(host.db)).toEqual([]);
    await act(host, async () => host.kit.auditSummary({ isStep: true }));
    expect(await writtenEntries(host.db)).toHaveLength(1);
  });

  it("S4 SRV-14: rows written in a table it does not edit are an effect; writing none or reading is not", async () => {
    const host = await auditTestHost();
    const edits = ["author"];
    await act(host, () => save(host), { edits });
    expect(await writtenEntries(host.db)).toMatchObject([{ outcome: "done", changes: [] }]);
    await act(host, () => host.db.selectFrom("note").selectAll().execute(), { edits });
    await act(host, () => host.db.deleteFrom("note").where("id", "=", "none").execute(), { edits });
    expect(await writtenEntries(host.db)).toHaveLength(1);
  });
});

describe("too many without effect", () => {
  it("S4 SRV-10: the host is asked for a refusal, never for what changed something", async () => {
    const isTooMany = vi.fn(async () => true);
    const host = await auditTestHost({ isTooMany });
    expect(await act(host, refuse)).toBe(409);
    expect(isTooMany).toHaveBeenCalledExactlyOnceWith(expect.anything(), "notes.saved");
    expect(await writtenEntries(host.db)).toEqual([]);
    await act(host, () => save(host));
    expect(isTooMany).toHaveBeenCalledOnce();
    expect(await writtenEntries(host.db)).toHaveLength(1);
  });
});

describe("an entry that cannot be written", () => {
  it("S4 SRV-2: the answer stays the handler's, and the host hears which one was lost", async () => {
    const onUnwritten = vi.fn(async () => undefined);
    const host = await auditTestHost({ onUnwritten });
    await host.db.deleteFrom("audit_head").execute();
    expect(await act(host, () => save(host))).toBe(200);
    expect(onUnwritten).toHaveBeenCalledExactlyOnceWith(expect.anything(), {
      error: expect.any(Error),
      type: "notes.saved",
    });
    expect(await host.db.selectFrom("note").select("id").execute()).toEqual([{ id: "n1" }]);
  });

  it("S4 SRV-2: a host that leaves no trace of it and throws instead fails the action, never in silence", async () => {
    const host = await auditTestHost();
    await host.db.deleteFrom("audit_head").execute();
    expect(await act(host, () => save(host))).toBe(500);
  });
});

describe("rows deleted and brought back", () => {
  const replacing = async () => {
    const note = { ...testTables["note"], isReplaced: true } as (typeof testTables)["note"];
    const host = await auditTestHost({ tables: { ...testTables, note } } as never);
    await host.db
      .insertInto("note")
      .values([row, { ...row, id: "n2" }, { ...row, id: "n3" }])
      .execute();
    return host;
  };
  const putBack =
    (host: AuditTestHost, rows: (Omit<typeof row, "token"> & { token: string | null })[]) => async () => {
      await host.db.deleteFrom("note").execute();
      await host.db.insertInto("note").values(rows).execute();
    };

  it("S4 SRV-11: only what differs is kept: one changed, one gone, one new; the one that is the same, nothing", async () => {
    const host = await replacing();
    const rows = [row, { ...row, id: "n2", title: "Chores", token: "t" }, { ...row, id: "n4" }];
    await act(host, putBack(host, rows));
    const [entry] = await writtenEntries(host.db);
    expect(entry?.changes.map(({ key, kind }) => [key, kind])).toEqual([
      [{ id: "n2" }, "update"],
      [{ id: "n3" }, "delete"],
      [{ id: "n4" }, "insert"],
    ]);
    expect(entry?.changes[0]?.fields).toEqual({
      title: ["Shopping", "Chores"],
      token: { changed: true },
    });
  });

  it("S4 SRV-11: all the same is no action", async () => {
    const host = await replacing();
    await act(host, putBack(host, [row, { ...row, id: "n2" }, { ...row, id: "n3" }]));
    expect(await writtenEntries(host.db)).toEqual([]);
  });
});
