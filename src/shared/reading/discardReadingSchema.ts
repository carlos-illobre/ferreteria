// RF-GE-07: the body of POST /api/reading/discard, the reading the user left without confirming.
import * as v from "valibot";

export const discardReadingSchema = v.object({ readingId: v.pipe(v.string(), v.uuid()) });
