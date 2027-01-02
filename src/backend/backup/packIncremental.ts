// RF-CF-34, ADR-0048 §18: an incremental copy, built and, before anything goes, rebuilt with its full one as a restore does: only if it gives the
// very same database it is one. null: it does not, or it is not worth it: the copy is a full one.
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { readFile, rm } from "node:fs/promises";
import { auditHeadOf } from "./auditHeadOf";
import type { Base } from "./baseFor";
import { rebuildDelta, writeDelta } from "./pageDelta";
import { checkedFacts, type PackedCopy, type TakenSnapshot } from "./prepareCopy";

// Past half of the full one, it saves too little for what it needs.
const mostOfFull = 0.5;

const sumOf = async (file: string): Promise<string> => {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(file)) hash.update(chunk as Buffer);
  return hash.digest("hex");
};

const rebuilds = async ({ file, raw }: TakenSnapshot, base: Base, delta: Buffer): Promise<boolean> => {
  const again = `${file}.again`;
  try {
    await rebuildDelta({ base: base.bytes, delta, file: again, maxBytes: Math.max(raw.bytes, 1) * 2 });
    return (await sumOf(again)) === raw.sha256;
  } catch (error) {
    console.error("An incremental copy could not be rebuilt; a full one is made:", error);
    return false;
  } finally {
    await rm(again, { force: true });
  }
};

export const packIncremental = async (snapshot: TakenSnapshot, base: Base): Promise<PackedCopy | null> => {
  const { file, raw } = snapshot;
  const out = `${file}.inc.gz`;
  await writeDelta({ base: base.path, file, out });
  const bytes = await readFile(out);
  if (bytes.length > base.bytes.length * mostOfFull || !(await rebuilds(snapshot, base, bytes))) return null;
  const facts = await checkedFacts(file);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const { name, sha256: baseSha256 } = base;
  return { raw, facts, audit: await auditHeadOf(file), bytes, sha256, base: { name, sha256: baseSha256 } };
};
