// Joining the host's groups of kinds (ADR-0056 §2 and §7): one record keyed by kind id; a repeated id, an empty
// permission or an empty place stop the host from starting.
import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { buildNoticeKinds } from "./buildNoticeKinds";
import { declareNoticeKind } from "./declareNoticeKind";

const kind = (permission: string, place: string) =>
  declareNoticeKind({ permission, place, params: v.object({}), text: () => "A notice." });

describe("buildNoticeKinds", () => {
  it("ADR-0056 §2: joins every group's kinds, each with its permission and place", () => {
    const kinds = buildNoticeKinds(
      { a: kind("notes.view", "notes") },
      { b: kind("backups.manage", "settings") },
    );
    expect(Object.keys(kinds)).toEqual(["a", "b"]);
    expect(kinds.b).toMatchObject({ permission: "backups.manage", place: "settings" });
  });

  it.each([
    [
      "a repeated id",
      [{ a: kind("notes.view", "notes") }, { a: kind("notes.view", "notes") }],
      "a is declared twice",
    ],
    ["an empty permission", [{ a: kind("", "notes") }], "a has an empty permission"],
    ["an empty place", [{ a: kind("notes.view", "") }], "a has an empty place"],
  ])("ADR-0056 §2: throws on %s", (_, groups, message) => {
    expect(() => buildNoticeKinds(...groups)).toThrow(message);
  });
});
