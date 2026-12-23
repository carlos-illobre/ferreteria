// RF-AN-05, RF-AN-07, RF-AU-11: every host gets the unexpected errors and the security kinds, seen and reviewed with
// the permissions it passes, counted; each reads its data as it is stored.
import { describe, expect, it } from "vitest";
import { buildKinds } from "./buildKinds";
import { genericKinds } from "./genericKinds";

const kinds = genericKinds({ errors: "app.errors", security: "app.security" });
const textOf = (id: string, data: unknown): string => kinds.find((kind) => kind.id === id)?.text(data) ?? "";

describe("genericKinds", () => {
  it("RF-AN-04: errors with the errors permission, the security ones with the security one, all counted", () => {
    expect(kinds.map(({ id, seeWith, reviewWith, repeat }) => [id, seeWith, reviewWith, repeat])).toEqual([
      ["serverError", "app.errors", "app.errors", "count"],
      ["screenError", "app.errors", "app.errors", "count"],
      ["suspiciousRequest", "app.security", "app.security", "count"],
      ["reportFlood", "app.security", "app.security", "count"],
    ]);
  });

  it("RF-AN-04: an empty permission fails when the host builds its kinds", () => {
    expect(() => buildKinds([], genericKinds({ errors: "", security: "app.security" }))).toThrow(
      /serverError/,
    );
    expect(buildKinds([], kinds).size).toBe(4);
  });

  it("ADR-0052 §7: each reads its data", () => {
    const error = { name: "TypeError", message: "x is undefined", frames: [], version: "1.2" };
    expect(textOf("serverError", { ...error, where: "GET /api/product/:id", status: 500 })).toBe(
      "GET /api/product/:id: TypeError: x is undefined",
    );
    expect(textOf("screenError", { ...error, screen: "/sell", cause: "error" })).toBe(
      "/sell: TypeError: x is undefined",
    );
    const requests = [
      { where: "POST /api/roles", code: "no_permission" },
      { where: "GET /api/users", code: "no_permission" },
    ];
    expect(textOf("suspiciousRequest", { requests })).toBe(
      "POST /api/roles (no_permission), GET /api/users (no_permission)",
    );
    expect(textOf("reportFlood", {})).toBe("Its error reports went past the limit per hour");
  });
});
