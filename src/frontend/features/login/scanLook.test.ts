// What the phone says with a computer's code (RF-US-02, RF-US-29; ADR-0047 §8): to come in it goes straight to the
// fingerprint; to confirm a change it asks first, in words that cannot be taken for coming in; what is missing says so.
import { describe, expect, it } from "vitest";
import type { CodePurpose } from "@modules/signin/shared/types";
import { scanLookOf } from "./components/scanLook";
import type { ScanStep } from "./components/useComputerScan";

const at = (step: ScanStep, purpose: CodePurpose): ReturnType<typeof scanLookOf> =>
  scanLookOf({
    step,
    computer: { browser: "Chrome", system: "Windows", askedAt: "10:00", isSameNetwork: false, purpose },
  });

describe("scanLookOf", () => {
  it("RF-US-02: to come in, the fingerprint, with a button only when it has to be put by hand", () => {
    expect(at("fingerprint", "enter")).toMatchObject({ title: "Poné la huella" });
    expect(at("fingerprint", "enter")?.button).toBeUndefined();
    expect(at("check", "enter")?.button).toBe("Poner la huella");
  });

  it("RF-US-29: to confirm a change, it asks whether it is theirs and says when to cancel", () => {
    const look = at("check", "confirm");
    expect(look?.title).toBe("¿Estás haciendo un cambio en esa compu?");
    expect(look?.says).toMatch(/Si no lo pediste vos recién, o alguien te mostró el código, cancelá\./);
  });

  it("RF-US-06: to connect this phone, it says in whose name and that nobody comes in on the computer", () => {
    const look = at("fingerprint", "connect");
    expect(look).toMatchObject({ sheetTitle: "Conectar el celular", title: "Poné la huella" });
    expect(look?.says).toMatch(/a tu nombre en este celular.+En esta compu no entra nadie:$/);
    expect(at("check", "connect")?.button).toBe("Poner la huella");
  });

  it("RF-US-02, RF-US-33: what is missing is the same for all; aiming says nothing", () => {
    for (const step of ["register", "google"] as const)
      expect(at(step, "enter")).toEqual(at(step, "confirm"));
    expect(scanLookOf({ step: "aim", computer: null })).toBeUndefined();
  });
});
