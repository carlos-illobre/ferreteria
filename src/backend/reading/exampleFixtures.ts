// Tests only (ADR-0046): the examples for the AI test (RF-GE-10) as a test wants them: no provider chosen, a photo
// read and confirmed with its answer, and kept examples written straight into the table.
import { vi } from "vitest";
import type { DocumentKind } from "@shared/reading/types";
import type { ExampleAnswer } from "./keepExample";
import { inventedDocuments } from "./mocks/inventedDocuments";
import type { ReadingApp } from "./testReading";
import { webpPhoto } from "./testReading";

export const noProviderChosen = (): void => {
  vi.stubEnv("AI_READER", "");
};

export const answerOf = (kind: DocumentKind): ExampleAnswer =>
  ({ kind, answer: inventedDocuments[kind] }) as ExampleAnswer;

// A photo of the kind read (not read: no provider chosen) and its id.
export const takePhoto = async (app: ReadingApp, kind: DocumentKind, seed = 1): Promise<string> =>
  ((await (await app.read(webpPhoto(seed), { kind })).json()) as { readingId: string }).readingId;

// Kept examples of each kind, without their photos.
export const addKept = async (
  app: ReadingApp,
  counts: Partial<Record<DocumentKind, number>>,
): Promise<void> => {
  for (const [kind, count] of Object.entries(counts) as [DocumentKind, number][])
    for (let at = 0; at < count; at += 1)
      await app.db
        .insertInto("ai_example")
        .values({
          id: crypto.randomUUID(),
          kind,
          answer: JSON.stringify(inventedDocuments[kind]),
          created_at: `2026-12-1${at}T15:00:00.000Z`,
        })
        .execute();
};

export const keptKinds = async (app: ReadingApp): Promise<string[]> =>
  (
    await app.db
      .selectFrom("ai_example")
      .select("kind")
      .where("answer", "is not", null)
      .orderBy("kind")
      .execute()
  ).map(({ kind }) => kind);
