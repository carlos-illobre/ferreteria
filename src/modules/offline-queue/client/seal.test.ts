// ADR-0060 §2 (RF-SC-21): what is sealed opens only with its key and in its place.
import { describe, expect, it } from "vitest";
import { sealedExample } from "../shared/sealedExample";
import type { KeptKey } from "./keyKeeper";
import { deviceKey, testDevice } from "./queueFixtures";
import { seal } from "./seal";
import { unseal } from "./unseal";

const keyNamed = async (id: string): Promise<KeptKey> => {
  const { keeper } = await testDevice();
  await keeper.keep(deviceKey(id));
  return (await keeper.read()) as KeptKey;
};

describe("the seal", () => {
  it("opens with its key and says nothing in the open", async () => {
    const key = await keyNamed("k1");
    const entry = await seal(key, 3, { total: 95000, what: "ñandú" });
    expect(entry).toMatchObject({ keyId: "k1", position: 3 });
    expect(Buffer.from(entry.sealed, "base64url").toString()).not.toContain("95000");
    expect(await unseal(key, entry)).toEqual({ total: 95000, what: "ñandú" });
    // What sealedEntrySchema takes.
    expect(entry.iv).toMatch(/^[\w-]{16}$/);
    expect(entry.sealed).toMatch(/^[\w-]+$/);
  });

  it("ADR-0060 §2: another key's, one moved to another place, one changed or one that is no text do not open", async () => {
    const key = await keyNamed("k1");
    const entry = await seal(key, 3, { a: 1 });
    expect(await unseal(await keyNamed("k1"), entry)).toBeUndefined();
    expect(await unseal(key, { ...entry, position: 4 })).toBeUndefined();
    expect(await unseal(key, { ...entry, keyId: "k2" })).toBeUndefined();
    expect(await unseal(key, { ...entry, sealed: `A${entry.sealed.slice(1)}B` })).toBeUndefined();
    expect(await unseal(key, { ...entry, sealed: "%%%" })).toBeUndefined();
  });

  it("the same thing sealed twice is not the same text", async () => {
    const key = await keyNamed("k1");
    expect((await seal(key, 1, "x")).iv).not.toBe((await seal(key, 1, "x")).iv);
  });

  it("ADR-0060 §2: understands the server: the same example opens here", async () => {
    const { secret, entry, value } = sealedExample;
    const { keeper } = await testDevice();
    await keeper.keep({ id: entry.keyId, secret, last: 0 });
    expect(await unseal((await keeper.read()) as KeptKey, entry)).toEqual(value);
  });
});
