// Tables of the reading of documents with AI (CU-18, ADR-0024 §1, ADR-0026 §2): the small record of each
// reading stays after its photo is deleted; the month's spending adds its costs (RNF-23). And the examples for the
// AI test (RF-GE-10, ADR-0034 §1), whose photo is ai-examples/<id>.webp in the files folder.
import type { ReadingOutcome } from "@shared/reading/aiFigures";
import type { DocumentKind } from "@shared/reading/types";

export interface ReadingTables {
  ai_reading: {
    id: string;
    // listRecipe: no photo, but how a supplier's list is read (ADR-0067 §9): its cost counts in the month all the same.
    kind: DocumentKind | "listRecipe";
    // The hash of the photo (its file is <hash>.webp), until the reading is confirmed or discarded.
    file_hash: string | null;
    bytes: number;
    duration_ms: number;
    // Millionths of a US dollar.
    cost_usd_e6: number;
    // The employee corrected what was read (RF-AN-03).
    is_corrected: 0 | 1;
    created_at: string;
    day: string;
  };
  // RF-CF-29: every attempt to read a photo, also those that failed or were repeated by the server: when, with what and
  // how it ended, never the photo, its name nor what it says. The one that was answered has its reading's id.
  ai_attempt: {
    id: string;
    // The photo's Idempotency-Key, made up by the device: the attempts at one photo share it (ADR-0034 §5).
    photo_key: string;
    // One of aiProviders and one of its aiModels, or «invented».
    provider: string;
    model: string;
    // Says nothing any more (ADR-0034 §8): every new row is «paid», the price it is counted at. Kept so that no column is
    // dropped in service hours and the version before can come back (ADR-0021 §3).
    plan: "free" | "paid";
    kind: DocumentKind;
    outcome: ReadingOutcome;
    // The server repeated it by itself.
    is_automatic: 0 | 1;
    duration_ms: number;
    input_tokens: number;
    output_tokens: number;
    // Millionths of a US dollar.
    cost_usd_e6: number;
    // What the person did with what was read; null while it waits, or when nothing was read.
    ended: "saved" | "corrected" | "discarded" | null;
    created_at: string;
  };
  ai_example: {
    id: string;
    kind: DocumentKind;
    // What was confirmed, as JSON of the document's reading schema; null while the screen has not confirmed it.
    answer: string | null;
    created_at: string;
  };
}
