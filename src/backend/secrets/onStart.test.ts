// At start (RF-CF-16, ADR-0049 §3.2, S3 SRV-9): the temporaries of writes cut by a stop go; the secrets stay.
import { mkdirSync, readdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { secretsDirOf, writeSecret } from "@backend/app/secretFiles";
import { testApp } from "@backend/app/testApp";
import { onStart } from "./onStart";

describe("the secrets at start", () => {
  it("S3 SRV-9: a cut write's temporary goes, with the value inside; the secret loaded stays", async () => {
    const { db, filesDir } = await testApp();
    const dir = secretsDirOf(filesDir);
    await writeSecret(dir, "github-issues-token", "github_pat_inventado1234");
    writeFileSync(join(dir, ".github-issues-token.0f6b.tmp"), "github_pat_cor");
    await onStart({ db, filesDir, clock: () => new Date() });
    expect(readdirSync(dir)).toEqual(["github-issues-token"]);
  });

  it("S3 SRV-9: with no secrets folder yet, nothing to do", async () => {
    const { db, filesDir } = await testApp();
    mkdirSync(filesDir, { recursive: true });
    await onStart({ db, filesDir, clock: () => new Date() });
    expect(readdirSync(join(filesDir, ".."))).not.toContain("secrets");
  });
});
