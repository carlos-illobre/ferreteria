// RF-GE-07: the reading a saved document came from (an invoice, a fixed cost's receipt), ended when it is saved;
// isCorrected says whether the user changed what was read (ADR-0024). null: typed by hand.
import * as v from "valibot";

export const readingUsedSchema = v.nullable(
  v.object({ readingId: v.pipe(v.string(), v.uuid()), isCorrected: v.boolean() }),
);
