// RF-US-28 RF-US-23: the notices without permission name the roles and people the server answered.
import { describe, expect, it } from "vitest";
import type { Lacking } from "./frame/frameAlerts";
import { namedLacking } from "./namedLacking";

const granters = { roles: ["Encargado"], people: ["Ana Pérez"] };

describe("namedLacking", () => {
  it("RF-US-28: sin permiso para una pantalla, dice qué rol hace falta y quién lo da", () => {
    expect(namedLacking({ kind: "screen", roles: null, people: [] }, granters)).toEqual({
      kind: "screen",
      ...granters,
    });
  });

  it("RF-US-23: sin roles, dice quién puede dar uno", () => {
    expect(namedLacking({ kind: "noRoles", people: [] }, granters)).toEqual({
      kind: "noRoles",
      people: ["Ana Pérez"],
    });
  });

  it("RF-US-28: mientras no se sabe, el aviso no nombra a nadie", () => {
    const lacking: Lacking = { kind: "screen", roles: null, people: [] };
    expect(namedLacking(lacking, null)).toBe(lacking);
  });
});
