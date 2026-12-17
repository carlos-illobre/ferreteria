// RF-GE-07, ADR-0026 §2: leaving a screen without confirming its reading discards it, so its photo is deleted.
import { http } from "@lib/http/http";

export const discardReading = async (readingId: string): Promise<void> => {
  await http.post("/api/reading/discard", { readingId });
};
