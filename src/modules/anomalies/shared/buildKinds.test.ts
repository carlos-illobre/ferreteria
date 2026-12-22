// The host's kinds of anomaly and who sees and reviews each (ADR-0052 §1, §7, RF-AN-04): joined once, refusing a
// repeated id or a kind without its permissions.
import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { lateReturn, syncFailed, viewer } from "../server/anomaliesFixtures";
import { buildKinds } from "./buildKinds";
import { declareKind } from "./declareKind";
import { reviewersOf, seersOf, visibleKinds } from "./visibleKinds";

const plain = (id: string, seeWith: string, reviewWith = seeWith) =>
  declareKind({ id, data: v.null(), seeWith, reviewWith, title: id, text: () => id, repeat: "once" });

describe("buildKinds", () => {
  it("ADR-0052 §7: the host's kinds and the generic ones, by id, each with its own text", () => {
    const kinds = buildKinds([lateReturn], [syncFailed]);
    expect([...kinds.keys()]).toEqual(["lateReturn", "syncFailed"]);
    expect(kinds.get("lateReturn")?.text({ book: "Dune", days: 3 })).toBe("Dune, 3 days late");
    expect(kinds.get("syncFailed")?.text({ service: "mail" })).toBe("mail did not answer");
  });

  it("ADR-0052 §7: a repeated id does not start", () => {
    expect(() => buildKinds([lateReturn], [plain("lateReturn", "x")])).toThrow(
      "Anomaly kind lateReturn is declared twice.",
    );
  });

  it.each([
    ["see", plain("blind", " ", "x")],
    ["review", plain("stuck", "x", "")],
  ])("RF-AN-04: a kind without a permission to %s it does not start", (_, kind) => {
    expect(() => buildKinds([kind], [])).toThrow("needs a permission to see it and one to review it");
  });
});

describe("visibleKinds", () => {
  const kinds = buildKinds([lateReturn, syncFailed, plain("lostBook", "loans.view", "loans.resolve")], []);

  it("RF-AN-04: a person sees only the kinds whose permission they hold", () => {
    const ids = (permissions: string[]) => visibleKinds(kinds, viewer("u1", permissions)).map(({ id }) => id);
    expect(ids(["loans.view"])).toEqual(["lateReturn", "lostBook"]);
    expect(ids(["ops.errors", "ops.review"])).toEqual(["syncFailed"]);
    expect(ids(["loans.resolve"])).toEqual([]);
  });

  it("RF-AN-04: every permission that sees or reviews some kind, once, for the host's guards and menu", () => {
    expect(seersOf(kinds)).toEqual(["loans.view", "ops.errors"]);
    expect(reviewersOf(kinds)).toEqual(["loans.resolve", "ops.review"]);
  });
});
