// RNF-30, ADR-0034 §3: a text the AI read, cut at max letters instead of refused: the reading was already paid.
import * as v from "valibot";

export const cutText = (
  max: number,
): v.SchemaWithPipe<readonly [v.StringSchema<undefined>, v.TransformAction<string, string>]> =>
  v.pipe(
    v.string(),
    v.transform((text) => text.slice(0, max)),
  );
