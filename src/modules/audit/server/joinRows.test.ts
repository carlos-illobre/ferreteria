// S11 SRV-1, RF-AU-05: the rows of a list an action changes are kept as one change, with only what changed of each.
import { describe, expect, it } from "vitest";
import type { NotedChange } from "./actionContext";
import type { TableDeclaration } from "./auditSetup";
import { joinRows } from "./joinRows";

const list: TableDeclaration = {
  key: ["user", "topic"],
  names: { table: "Topics", fields: {} },
  targetsOf: () => [],
  asFields: { field: "topic", value: "tone", absent: "none" },
};
const tables = { list, note: { ...list, asFields: undefined } as unknown as TableDeclaration };
const row = (topic: string, kind: NotedChange["kind"], fields: NotedChange["fields"]): NotedChange => ({
  ...{ table: "list", key: { user: "u1", topic }, kind, fields },
  targets: [{ kind: "topic", id: topic, name: null }],
});

describe("the rows of a list", () => {
  it("S11 SRV-1: one change, with the before and after of each; no row is not an empty value", () => {
    const changes = [
      row("gone", "delete", { user: ["u1", null], topic: ["gone", null], tone: ["low", null] }),
      row("new", "insert", { user: [null, "u1"], topic: [null, "new"], tone: [null, "high"] }),
      row("newEmpty", "insert", { user: [null, "u1"], topic: [null, "newEmpty"] }),
      row("other", "update", { tone: ["low", null] }),
      row("hidden", "update", { tone: { changed: true } }),
    ];
    expect(joinRows(changes, tables)).toEqual([
      {
        ...{ table: "list", key: { user: "u1" }, kind: "update" },
        fields: {
          gone: ["low", "none"],
          new: ["none", "high"],
          newEmpty: ["none", null],
          other: ["low", null],
          hidden: { changed: true },
        },
        targets: changes.flatMap(({ targets }) => targets),
      },
    ]);
  });

  it("S11 SRV-1: another list, any other table and a write without detail stay apart, in their order", () => {
    const note: NotedChange = { ...row("a", "update", {}), table: "note" };
    const unread: NotedChange = { ...row("a", "unknown", {}), key: null };
    const theirs = { ...row("a", "update", { tone: ["low", "high"] }), key: { user: "u2", topic: "a" } };
    const joined = joinRows(
      [note, row("a", "update", { tone: ["low", "high"] }), unread, theirs, note],
      tables,
    );
    expect(joined.map(({ table, key }) => [table, key])).toEqual([
      ["note", note.key],
      ["list", { user: "u1" }],
      ["list", null],
      ["list", { user: "u2" }],
      ["note", note.key],
    ]);
  });
});
