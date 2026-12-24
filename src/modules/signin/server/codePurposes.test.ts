// A code of a computer serves only for what it was asked (RF-US-02, RF-US-29; ADR-0047 §8, ADR-0031 §4): one to confirm
// who acts never signs anyone in, and one to come in never confirms.
import * as webauthn from "@simplewebauthn/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ComputerCode } from "../shared/types";
import {
  answer,
  answerToEnter,
  approve,
  askFingerprint,
  codeOf,
  confirmations,
  counter,
  read,
  refuse,
  type Counter,
} from "./confirmCodeFixtures";

vi.mock("@simplewebauthn/server", { spy: true });
beforeEach(() => {
  vi.mocked(webauthn.verifyAuthenticationResponse).mockResolvedValue({
    verified: true,
    authenticationInfo: { newCounter: 5 },
  } as webauthn.VerifiedAuthenticationResponse);
});
afterEach(() => vi.resetAllMocks());

const gone = [410, "code_expired"];
const enterWith = ({ host, ip }: Counter, secret: string): Promise<Response> =>
  host.post("/qr/enter", { cookie: "", ip, body: { secret } });

describe("the two purposes of a code", () => {
  it("RF-US-29, RF-US-02: a code to confirm never signs anyone in, approved or not", async () => {
    const at = await counter();
    await read(at);
    await askFingerprint(at);
    expect(await codeOf(await answerToEnter(at))).toEqual(gone);
    expect(await codeOf(await enterWith(at, at.code.secret))).toEqual(gone);
    expect((await approve(at)).status).toBe(200);
    expect(await codeOf(await enterWith(at, at.code.secret))).toEqual(gone);
  });

  it("RF-US-29, RF-US-02: a code to come in never confirms nor is refused as one, and still lets the computer in", async () => {
    const at = await counter();
    const response = await at.host.post("/qr/new", { cookie: at.computer, ip: at.ip });
    const code = (await response.json()) as ComputerCode;
    const toEnter = { ...at, code: { ...code, hasFingerprint: true } };
    expect(await (await read(toEnter)).json()).toMatchObject({ computer: { purpose: "enter" } });
    await askFingerprint(toEnter);
    expect(await codeOf(await answer(toEnter))).toEqual(gone);
    expect(await codeOf(await refuse(toEnter))).toEqual(gone);
    expect((await answerToEnter(toEnter)).status).toBe(200);
    expect(await confirmations(at)).toEqual([]);
    expect((await enterWith(at, code.secret)).status).toBe(200);
  });
});
