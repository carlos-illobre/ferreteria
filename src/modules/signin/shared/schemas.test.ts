// What a client may send to sign in (CU-01, ADR-0031 §1, §3–4): WebAuthn's JSON within bounds (RNF-30), the
// computer's code and secret, and only a path of the app's own to come back to after confirming (RF-US-29, RNF-29).
import * as v from "valibot";
import { describe, expect, it } from "vitest";
import {
  approvalSchema,
  authenticationSchema,
  codeSecretSchema,
  codeWaitSchema,
  computerCodeSchema,
  confirmBackSchema,
  deviceSchema,
  googleConfirmSchema,
  registrationSchema,
} from "./schemas";

const fits = (schema: v.GenericSchema, value: unknown): boolean => v.safeParse(schema, value).success;

const credential = { id: "abc", rawId: "abc", type: "public-key", clientExtensionResults: {} };
const registration = {
  ...credential,
  authenticatorAttachment: "platform",
  response: { clientDataJSON: "e30", attestationObject: "o2Nm", transports: ["internal", "hybrid"] },
};
const assertion = {
  ...credential,
  response: { clientDataJSON: "e30", authenticatorData: "SZYN", signature: "MEUC", userHandle: "dTE" },
};
const code = "A".repeat(22);
const secret = "b".repeat(43);

describe("sign-in schemas", () => {
  it("RF-US-05, RF-US-09: the device is a phone or a computer", () => {
    expect(fits(deviceSchema, "phone")).toBe(true);
    expect(fits(deviceSchema, "computer")).toBe(true);
    expect(fits(deviceSchema, "tablet")).toBe(false);
  });

  it("ADR-0031 §3: a passkey's registration and the day's fingerprint, as the browser builds them", () => {
    expect(fits(registrationSchema, registration)).toBe(true);
    expect(fits(authenticationSchema, assertion)).toBe(true);
    expect(fits(registrationSchema, { ...registration, type: "password" })).toBe(false);
    expect(
      fits(registrationSchema, {
        ...registration,
        response: { ...registration.response, transports: ["x"] },
      }),
    ).toBe(false);
    expect(
      fits(authenticationSchema, { ...assertion, response: { ...assertion.response, signature: "a+b" } }),
    ).toBe(false);
  });

  it("RNF-30: an attestation with its certificates fits; one past 16 KiB does not", () => {
    const sized = (length: number): unknown => ({
      ...registration,
      response: { ...registration.response, attestationObject: "a".repeat(length) },
    });
    expect(fits(registrationSchema, sized(16_384))).toBe(true);
    expect(fits(registrationSchema, sized(16_385))).toBe(false);
  });

  it("RF-US-02: the computer's code is 16 random bytes and its secret 32; the approval carries the fingerprint", () => {
    expect(fits(computerCodeSchema, { code })).toBe(true);
    expect(fits(computerCodeSchema, { code: code.slice(1) })).toBe(false);
    expect(fits(codeSecretSchema, { secret })).toBe(true);
    expect(fits(codeSecretSchema, { secret: `${secret.slice(1)}=` })).toBe(false);
    expect(fits(codeWaitSchema, { secret, after: "read" })).toBe(true);
    expect(fits(codeWaitSchema, { secret, after: "approved" })).toBe(false);
    expect(fits(approvalSchema, { code, assertion })).toBe(true);
    expect(fits(approvalSchema, { code })).toBe(false);
  });

  it.each(["/", "/admin", "/roles/x", "/roles/caja-1"])(
    "RF-US-29, RNF-29: %s is a path of the app's own",
    (back) => {
      expect(fits(googleConfirmSchema, { back })).toBe(true);
    },
  );

  it.each([
    "",
    "admin",
    "//ejemplo.com",
    "https://ejemplo.com/",
    "/admin?x=1",
    "/../admin",
    `/${"a".repeat(200)}`,
  ])("RF-US-29, RNF-29: %s is not a screen to come back to", (back) => {
    expect(fits(confirmBackSchema, back)).toBe(false);
  });
});
