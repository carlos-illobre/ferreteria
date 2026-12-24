// RF-US-29 ADR-0049 §3.1: the computer's gate promises a change ready only when one waits.
import { describe, expect, it } from "vitest";
import { googleConfirmText } from "./googleConfirmText";

describe("the way back from Google", () => {
  it("RF-US-29: a change waiting comes back ready", () => {
    expect(googleConfirmText(false)).toBe(
      "Entrá otra vez con tu cuenta de Google: volvés a esta pantalla con el cambio listo.",
    );
  });

  it("ADR-0049 §3.1: a preparation only comes back to go on", () => {
    expect(googleConfirmText(true)).toBe(
      "Entrá otra vez con tu cuenta de Google: volvés a esta pantalla para seguir.",
    );
  });
});
