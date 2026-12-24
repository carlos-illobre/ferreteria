// A type declared isNeverRecorded (RF-AU-02, ADR-0050 §1.1): its route is audited like every other, but nobody did it.
import { expect, it } from "vitest";
import { act, auditTestHost, writtenEntries } from "./auditFixtures";

const note = { id: "n1", title: "Shopping", author_id: null, views: 0, token: null };

it("RF-AU-02: a type declared as never recorded writes nothing, done or refused", async () => {
  const host = await auditTestHost();
  const given = { type: "notes.pageFailed" };
  expect(await act(host, () => host.db.insertInto("note").values(note).execute(), given)).toBe(200);
  expect(await act(host, async (c) => c.json({ code: "no" }, 403), given)).toBe(403);
  expect(await writtenEntries(host.db)).toEqual([]);
});
