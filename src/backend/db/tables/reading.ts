// Tables of the reading of documents with AI (CU-18, ADR-0024 §1, ADR-0026 §2): the small record of each
// reading stays after its photo is deleted; the month's spending adds its costs (RNF-23).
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
}
