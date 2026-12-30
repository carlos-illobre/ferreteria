// A code of a computer serves only for what it was asked (RF-US-02, RF-US-29; ADR-0047 §8, ADR-0031 §4): one to confirm
// who acts never signs anyone in, and one to come in never confirms, and one to connect a phone (RF-US-06) only signs that phone in.
import * as webauthn from "@simplewebauthn/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { ComputerCode } from "../shared/types";
import {
  answer,
  answerToConnect,
  answerToEnter,
  approve,
  askFingerprint,
  codeOf,
  confirmations,
  counter,
  otherPhone,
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

describe("the purposes of a code", () => {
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

  // The computer's code to connect a phone.
  const toConnect = async (): Promise<Counter> => {
    const at = await counter();
    const response = await at.host.post("/connect/code", { cookie: at.computer, ip: at.ip });
    return { ...at, code: { ...((await response.json()) as ComputerCode), hasFingerprint: true } };
  };

  it("RF-US-06: a code to connect a phone signs the phone in and never the computer, whoever approves it", async () => {
    const at = await toConnect();
    const passkey = "other-credential";
    await otherPhone(at);
    expect(await (await read(at, "")).json()).toMatchObject({ computer: { purpose: "connect" } });
    await askFingerprint(at, "");
    expect(await codeOf(await answerToEnter(at, { cookie: "", passkey }))).toEqual(gone);
    expect(await codeOf(await answer(at, { cookie: "", passkey }))).toEqual(gone);
    const connected = await answerToConnect(at, { cookie: "", passkey });
    expect(await connected.json()).toEqual({ isApproved: true, phone: "entered" });
    const cookie = String(connected.headers.getSetCookie()[0]).replace(/;.*/, "");
    expect(await (await at.host.send("/me", cookie)).json()).toMatchObject({ userId: "u2", device: "phone" });
    expect(await codeOf(await enterWith(at, at.code.secret))).toEqual(gone);
    expect(await confirmations(at)).toEqual([]);
  });

  it("RF-US-06: a phone where somebody else is in is not connected, and keeps who was in", async () => {
    const at = await toConnect();
    const phone = await otherPhone(at);
    await askFingerprint(at, "");
    const refused = await answerToConnect(at, { cookie: phone });
    expect(await codeOf(refused)).toEqual([403, "phone_of_other_account"]);
    expect(await (await at.host.send("/me", phone)).json()).toMatchObject({ userId: "u2" });
  });

  it("RF-US-06: neither a code to come in nor one to confirm connects a phone", async () => {
    const at = await counter();
    await askFingerprint(at);
    expect(await codeOf(await answerToConnect(at))).toEqual(gone);
    const code = (await (await at.host.post("/qr/new", { cookie: "", ip: at.ip })).json()) as ComputerCode;
    const toEnter = { ...at, code: { ...code, hasFingerprint: true } };
    await askFingerprint(toEnter);
    expect(await codeOf(await answerToConnect(toEnter))).toEqual(gone);
  });
});
