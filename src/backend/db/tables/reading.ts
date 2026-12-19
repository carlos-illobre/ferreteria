// Tables of the reading of documents with AI (CU-18, ADR-0024 §1, ADR-0026 §2): the small record of each
// reading stays after its photo is deleted; the month's spending adds its costs (RNF-23). And the examples for the
// AI test (RF-GE-10, ADR-0034 §1), whose photo is ai-examples/<id>.webp in the files folder.
import type { DocumentKind } from "@shared/reading/types";

export interface ReadingTables {
  ai_reading: {
    id: string;
    kind: DocumentKind;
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
  ai_example: {
    id: string;
    kind: DocumentKind;
    // What was confirmed, as JSON of the document's reading schema; null while the screen has not confirmed it.
    answer: string | null;
    created_at: string;
  };
}
