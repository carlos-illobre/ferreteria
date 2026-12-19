// RF-US-22 RF-US-23 RF-US-28: the texts of the «sin permiso» notices.
import { describe, expect, it } from "vitest";
import { grantTexts } from "./grantTexts";

describe("the notice of a screen without permission", () => {
  it("RF-US-28: names the role and who can give it, as the requirement says it", () => {
    expect(grantTexts.need("Reportes", ["Gerencia"])).toBe("Para ver Reportes hace falta el rol Gerencia.");
    expect(grantTexts.who(["Ana Pérez", "Juan Gómez"])).toBe("Te lo pueden dar: Ana Pérez, Juan Gómez.");
  });

  it("RF-US-28: several roles are offered as one of them; one person, in the singular", () => {
    expect(grantTexts.need("Reportes", ["Encargado", "Gerencia", "Dueño"])).toBe(
      "Para ver Reportes hace falta uno de estos roles: Encargado, Gerencia o Dueño.",
    );
    expect(grantTexts.who(["Ana Pérez"])).toBe("Te lo puede dar: Ana Pérez.");
  });

  it("RF-US-28: no role has it yet, and nobody to name: whoever runs the system", () => {
    expect(grantTexts.need("Reportes", [])).toBe(
      "Para ver Reportes hace falta un permiso que todavía no tiene ningún rol.",
    );
    expect(grantTexts.who([])).toBe("Pedíselo a quien maneja el sistema.");
  });
});

describe("the notice of an account without roles", () => {
  it("RF-US-23 RF-US-28: names who can give it a role", () => {
    expect(grantTexts.noRoles(["Ana Pérez", "Juan Gómez"])).toBe(
      "Te pueden dar un rol: Ana Pérez, Juan Gómez.",
    );
    expect(grantTexts.noRoles(["Ana Pérez"])).toBe("Te puede dar un rol: Ana Pérez.");
    expect(grantTexts.noRoles([])).toBe("Pedile un rol a quien maneja el sistema.");
  });
});
