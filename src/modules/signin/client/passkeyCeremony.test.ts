// ADR-0053 §1 (CU-01, RF-US-09, RF-US-29): the passkey ceremonies with the browser library replaced: they hand the
// server's options to it and give back its answer, a refusal comes through as it is, and a closed prompt reads as
// cancelled.
import { beforeEach, describe, expect, it, vi } from "vitest";
import type {
  AuthenticationResponseJSON,
  PublicKeyCredentialCreationOptionsJSON,
  PublicKeyCredentialRequestOptionsJSON,
  RegistrationResponseJSON,
} from "@simplewebauthn/browser";
import { createPasskey, isCeremonyCancelled, signWithPasskey } from "./passkeyCeremony";

const browser = vi.hoisted(() => ({ startRegistration: vi.fn(), startAuthentication: vi.fn() }));
vi.mock("@simplewebauthn/browser", () => browser);

const creation = { challenge: "made-up-challenge" } as PublicKeyCredentialCreationOptionsJSON;
const request = { challenge: "made-up-challenge" } as PublicKeyCredentialRequestOptionsJSON;
const named = (name: string): Error => Object.assign(new Error(name), { name });

beforeEach(() => vi.clearAllMocks());

describe("createPasskey (CU-01 «la primera vez»)", () => {
  it("registers with the server's options and gives back the browser's answer", async () => {
    const answer = { id: "made-up-passkey" } as RegistrationResponseJSON;
    browser.startRegistration.mockResolvedValue(answer);
    await expect(createPasskey(creation)).resolves.toBe(answer);
    expect(browser.startRegistration).toHaveBeenCalledWith({ optionsJSON: creation });
  });

  it("lets a refusal of the browser through, unchanged", async () => {
    const refused = named("InvalidStateError");
    browser.startRegistration.mockRejectedValue(refused);
    await expect(createPasskey(creation)).rejects.toBe(refused);
  });
});

describe("signWithPasskey (RF-US-09, RF-US-29)", () => {
  it("signs the server's challenge and gives back the browser's answer", async () => {
    const answer = { id: "made-up-passkey" } as AuthenticationResponseJSON;
    browser.startAuthentication.mockResolvedValue(answer);
    await expect(signWithPasskey(request)).resolves.toBe(answer);
    expect(browser.startAuthentication).toHaveBeenCalledWith({ optionsJSON: request });
  });

  it("lets a cancelled prompt through, read as cancelled", async () => {
    browser.startAuthentication.mockRejectedValue(named("NotAllowedError"));
    const error: unknown = await signWithPasskey(request).catch((thrown: unknown) => thrown);
    expect(isCeremonyCancelled(error)).toBe(true);
  });
});

describe("isCeremonyCancelled (CU-01: closing the prompt is no failure)", () => {
  it("is true when the person closes the prompt or it times out", () => {
    expect(isCeremonyCancelled(named("NotAllowedError"))).toBe(true);
    expect(isCeremonyCancelled(named("AbortError"))).toBe(true);
  });

  it("is false for a refusal, or for anything that is not an error", () => {
    expect(isCeremonyCancelled(named("InvalidStateError"))).toBe(false);
    expect(isCeremonyCancelled("NotAllowedError")).toBe(false);
  });
});
