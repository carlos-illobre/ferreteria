// RF-CF-16 ADR-0049 §3: the secrets screen names each key in plain words, with what stops working without it and
// why its test refused one.
import { describe, expect, it } from "vitest";
import { secretIds } from "@shared/secrets/secretCatalog";
import { secretLooks } from "./secretLooks";

describe("secretLooks", () => {
  it("RF-CF-16: cada clave dice para qué sirve y qué deja de andar sin ella, sin la palabra «token»", () => {
    expect(Object.keys(secretLooks)).toEqual(secretIds);
    for (const look of Object.values(secretLooks)) {
      expect(look.use ?? look.name).toMatch(/^La clave /);
      expect(look.without).toMatch(/^Sin ella /);
      expect(JSON.stringify(look)).not.toMatch(/token/i);
    }
  });

  it("ADR-0049 §3.5: cada rechazo de la prueba dice que no se guardó", () => {
    for (const look of Object.values(secretLooks))
      for (const text of Object.values(look.refusals)) expect(text).toMatch(/No se guardó/);
  });
});
