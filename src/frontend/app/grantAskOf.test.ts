// RF-US-28 RF-US-23: what the notice asks the server about who can give the missing permission.
import { describe, expect, it } from "vitest";
import type { Lacking } from "./frame/frameAlerts";
import { grantAskOf } from "./grantAskOf";

const screen: Lacking = { kind: "screen", roles: null, people: [] };

describe("grantAskOf", () => {
  it("RF-US-28: una pantalla pregunta por el permiso que la abre; una pestaña, por el de su pestaña", () => {
    expect(grantAskOf(screen, "reports")).toEqual({ permission: "reports.view" });
    expect(grantAskOf(screen, "orders")).toEqual({ permission: "orders.manage" });
  });

  it("RF-US-23: una cuenta sin roles pregunta quién da un rol; una entrada desconocida, lo mismo", () => {
    expect(grantAskOf({ kind: "noRoles", people: [] }, "sell")).toEqual({});
    expect(grantAskOf(screen, "nowhere")).toEqual({});
  });
});
