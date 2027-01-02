// RF-CF-34, ADR-0048 §18: what changed of a database since its last full copy, by pages: a snapshot is written compact and in the same
// order (ADR-0048 §6), so most of its pages are the ones of before, wherever they are now. Only the new ones go, with a
// list that says where each of the others is in the full one. Read by parts: neither database is ever whole in memory.
import { createHash } from "node:crypto";
import { createReadStream, createWriteStream } from "node:fs";
import { open, rm } from "node:fs/promises";
import { Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { promisify } from "node:util";
import { createGunzip, createGzip, gunzip } from "node:zlib";
import { capped } from "./capped";

const pageBytes = 4096;
const wordBytes = 4;
// Where a page is new.
const fresh = -1;

// A database is always whole pages.
const pagesOf = async function* (source: AsyncIterable<Buffer>): AsyncGenerator<Buffer> {
  let rest: Buffer = Buffer.alloc(0);
  for await (const chunk of source) {
    const held = Buffer.concat([rest, chunk]);
    let at = 0;
    for (; at + pageBytes <= held.length; at += pageBytes) yield held.subarray(at, at + pageBytes);
    rest = held.subarray(at);
  }
  if (rest.length > 0) throw new Error("Not a whole number of pages.");
};

const hashOf = (page: Buffer): string => createHash("sha256").update(page).digest("base64");

const readPages = (file: string): AsyncGenerator<Buffer> =>
  pagesOf(createReadStream(file) as AsyncIterable<Buffer>);

const indexOf = async (gz: string): Promise<Map<string, number>> => {
  const unzipped = createReadStream(gz).pipe(createGunzip());
  const index = new Map<string, number>();
  let at = 0;
  for await (const page of pagesOf(unzipped as AsyncIterable<Buffer>)) index.set(hashOf(page), at++);
  return index;
};

interface Delta {
  // The full copy's .db.gz.
  base: string;
  // The snapshot of now.
  file: string;
  // The .gz it writes.
  out: string;
}

export const writeDelta = async ({ base, file, out }: Delta): Promise<void> => {
  const index = await indexOf(base);
  const places: number[] = [];
  for await (const page of readPages(file)) places.push(index.get(hashOf(page)) ?? fresh);
  const header = Buffer.alloc(wordBytes * (places.length + 1));
  header.writeInt32LE(places.length, 0);
  places.forEach((place, at) => header.writeInt32LE(place, wordBytes * (at + 1)));
  const parts = async function* (): AsyncGenerator<Buffer> {
    yield header;
    let at = 0;
    for await (const page of readPages(file)) if (places[at++] === fresh) yield page;
  };
  await pipeline(Readable.from(parts()), createGzip(), createWriteStream(out));
};

interface Rebuilding {
  base: Buffer;
  delta: Buffer;
  // Where the database is left; a path that does not exist yet.
  file: string;
  // The most bytes each may decompress to.
  maxBytes: number;
}

const unzip = promisify(gunzip);

// Throws when they do not fit each other. Whether it is the database that was copied, its SHA-256 says (wholeCopy).
export const rebuildDelta = async ({ base, delta, file, maxBytes }: Rebuilding): Promise<void> => {
  const full = `${file}.full`;
  await pipeline(Readable.from([base]), createGunzip(), capped(maxBytes), createWriteStream(full));
  const source = await open(full, "r");
  try {
    const changes = await unzip(delta, { maxOutputLength: maxBytes });
    const count = changes.readInt32LE(0);
    if (count * pageBytes > maxBytes) throw new Error("The copy decompresses past its size.");
    let next = wordBytes * (count + 1);
    const pages = async function* (): AsyncGenerator<Buffer> {
      for (let at = 1; at <= count; at += 1) {
        const place = changes.readInt32LE(wordBytes * at);
        if (place === fresh) {
          yield changes.subarray(next, next + pageBytes);
          next += pageBytes;
          continue;
        }
        const page = Buffer.alloc(pageBytes);
        const { bytesRead } = await source.read(page, 0, pageBytes, place * pageBytes);
        if (bytesRead !== pageBytes) throw new Error("It is not the full copy of this one.");
        yield page;
      }
    };
    await pipeline(Readable.from(pages()), createWriteStream(file));
  } finally {
    await source.close();
    await rm(full, { force: true });
  }
};
