// RF-CF-16 ADR-0049 §3: the secrets screen names each key in plain words, with what stops working without it.
import { describe, expect, it } from "vitest";
import { secretLooks } from "./secretLooks";

describe("secretLooks", () => {
  it("RF-CF-16: cada clave dice para qué sirve y qué deja de andar sin ella, sin la palabra «token»", () => {
    for (const look of Object.values(secretLooks)) {
      expect(look.use).toMatch(/^La clave /);
      expect(look.without).toMatch(/^Sin ella /);
      expect(JSON.stringify(look)).not.toMatch(/token/i);
    }
  });
});
