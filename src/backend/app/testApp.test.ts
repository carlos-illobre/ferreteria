// The backend test harness (ADR-0046): each app keeps its own secrets folder (ADR-0049 §3.2), so tests running at the
// same time never read each other's secrets.
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { readSecret, secretsDirOf, writeSecret } from "./secretFiles";
import { testApp } from "./testApp";

describe("testApp (ADR-0046)", () => {
  it("ADR-0049 §3.2: two apps never share data/secrets/, and a new one starts with none", async () => {
    const first = await testApp();
    const second = await testApp();
    expect(secretsDirOf(first.filesDir)).not.toBe(secretsDirOf(second.filesDir));
    expect(existsSync(first.filesDir)).toBe(true);

    await writeSecret(secretsDirOf(first.filesDir), "drive-token", "token-inventado-1234");

    expect(await readSecret(secretsDirOf(first.filesDir), "drive-token", {})).toBe("token-inventado-1234");
    expect(await readSecret(secretsDirOf(second.filesDir), "drive-token", {})).toBeUndefined();
    expect(await readSecret(secretsDirOf((await testApp()).filesDir), "drive-token", {})).toBeUndefined();
  });
});
