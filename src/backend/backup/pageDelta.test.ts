// RF-CF-34, ADR-0048 §18: what changed by pages: put together it is the very same file; what does not fit is refused, and nothing is
// written past its size.
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync, gzipSync } from "node:zlib";
import { describe, expect, it } from "vitest";
import { tempFolder } from "@backend/app/tempFolder";
import { rebuildDelta, writeDelta } from "./pageDelta";

const page = (letter: string): Buffer => Buffer.alloc(4096, letter);
const maxBytes = 1_000_000;

const made = async (before: string, now: string) => {
  const folder = tempFolder();
  const [base, file, out] = ["full.gz", "now.db", "out.gz"].map((name) => join(folder, name)) as [
    string,
    string,
    string,
  ];
  writeFileSync(base, gzipSync(Buffer.concat([...before].map(page))));
  writeFileSync(file, Buffer.concat([...now].map(page)));
  await writeDelta({ base, file, out });
  return { base: readFileSync(base), delta: readFileSync(out), file, again: join(folder, "again.db") };
};

describe("pageDelta", () => {
  it.each([
    ["some new, some moved, some gone", "abcd", "dbxay"],
    ["the same", "abc", "abc"],
    ["all new", "abc", "xyz"],
    ["repeated", "aab", "aabbaa"],
  ])("RF-CF-34: %s: together they give the same file", async (_, before, now) => {
    const { base, delta, file, again } = await made(before, now);
    await rebuildDelta({ base, delta, file: again, maxBytes });
    expect(readFileSync(again).equals(readFileSync(file))).toBe(true);
    expect(existsSync(`${again}.full`)).toBe(false);
  });

  it("RF-CF-34: only the new pages go", async () => {
    const { delta } = await made("abcd", "dbxa");
    expect(gunzipSync(delta)).toHaveLength(4 * 5 + 4096);
  });

  it("RF-CF-34: with another full one, or past its size, it is refused", async () => {
    const { base, delta, again } = await made("abcd", "dbxa");
    const short = gzipSync(page("a"));
    await expect(rebuildDelta({ base: short, delta, file: again, maxBytes })).rejects.toThrow(
      "not the full copy",
    );
    await expect(rebuildDelta({ base, delta, file: again, maxBytes: 5000 })).rejects.toThrow("past its size");
    const many = gzipSync(Buffer.from([0xff, 0xff, 0xff, 0x0f]));
    await expect(rebuildDelta({ base, delta: many, file: again, maxBytes })).rejects.toThrow("past its size");
  });

  it("RF-CF-34: what is not whole pages is not a database", async () => {
    const folder = tempFolder();
    const [base, file] = [join(folder, "full.gz"), join(folder, "now.db")];
    writeFileSync(base, gzipSync(page("a")));
    writeFileSync(file, Buffer.alloc(5000));
    await expect(writeDelta({ base, file, out: join(folder, "out") })).rejects.toThrow("whole number");
  });
});
