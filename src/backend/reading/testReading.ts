// The harness of the reading tests (ADR-0046): a made-up feature route that reads a photo with readPhoto, as
// the features' read routes do, and one that confirms it as their save actions do (confirmReading); made-up WebP
// photos and the files left on disk. Whoever imports it reads with the invented reader, as if a provider were
// chosen (reader.ts); a test of no provider chosen unsets AI_READER.
import { createHash } from "node:crypto";
import { existsSync, readdirSync } from "node:fs";
import { Hono } from "hono";
import { vi } from "vitest";
import type { AppEnv } from "@backend/app/appEnv";
import { testApp, type TestApp } from "@backend/app/testApp";
import type { DocumentKind } from "@shared/reading/types";
import { liveType } from "@modules/request-guard/shared/liveEvents";
import { idempotencyKeyHeader } from "@modules/request-guard/shared/protocol";
import { confirmReading } from "./confirmReading";
import { examplesDir } from "./examplePhoto";
import type { ExampleAnswer } from "./keepExample";
import { readPhoto } from "./readPhoto";

vi.stubEnv("AI_READER", "invented");

export interface ReadingApp extends TestApp {
  // POST of a photo to the made-up read route; the key, to retry; seen while it is read, each line as it is or as its route
  // shows it: what was written, late the first ones, and «rota» breaks it.
  read: (
    photo: Uint8Array,
    init?: { kind?: DocumentKind; key?: string; isLive?: boolean; shown?: boolean },
  ) => Promise<Response>;
  // The made-up save action of what was typed or read from the reading.
  confirm: (readingId: string, answer: ExampleAnswer) => Promise<Response>;
  // The photos stored on disk, and those of the examples (RF-GE-10).
  files: () => string[];
  examples: () => string[];
}

const writtenOf = async ({ written }: { written: string }): Promise<string> => {
  if (written === "rota") throw new Error("It cannot be shown.");
  if (written === "lenta") await new Promise((resolve) => setTimeout(resolve, 20));
  return written;
};

const probe = new Hono<AppEnv>()
  .post("/shown/notebook", async (c) => c.json(await readPhoto(c, "notebook", { shown: writtenOf })))
  .post("/read/:kind", async (c) => c.json(await readPhoto(c, c.req.param("kind") as DocumentKind)))
  .post("/confirm", async (c) => {
    const { readingId, answer } = await c.req.json<{ readingId: string; answer: ExampleAnswer }>();
    await confirmReading(c, { readingId, isCorrected: false }, () => answer);
    return c.json({});
  });

// A different made-up WebP for each seed.
export const webpPhoto = (seed: number): Uint8Array => {
  const photo = new Uint8Array(64).fill(seed);
  photo.set([..."RIFF"].map((char) => char.charCodeAt(0)));
  photo.set(
    [..."WEBP"].map((char) => char.charCodeAt(0)),
    8,
  );
  return photo;
};

export const hashOf = (photo: Uint8Array): string => createHash("sha256").update(photo).digest("hex");

export const testReading = async (): Promise<ReadingApp> => {
  const app = await testApp({ routes: { "../probe/routes.ts": { routes: probe } } });
  const dir = examplesDir(app.filesDir);
  return {
    ...app,
    read: (photo, init) => {
      const { kind, key, isLive, shown } = { kind: "receipt", key: crypto.randomUUID(), ...init };
      const headers = { "Content-Type": "image/webp", [idempotencyKeyHeader]: key };
      return app.request(`/api/probe/${shown ? "shown" : "read"}/${kind}`, {
        method: "POST",
        body: photo,
        headers: isLive ? { ...headers, Accept: liveType } : headers,
      });
    },
    confirm: (readingId, answer) =>
      app.request("/api/probe/confirm", { method: "POST", body: JSON.stringify({ readingId, answer }) }),
    files: () => readdirSync(app.filesDir).filter((name) => name !== "ai-examples"),
    examples: () => (existsSync(dir) ? readdirSync(dir) : []),
  };
};
