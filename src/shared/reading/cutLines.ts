// RNF-30, ADR-0034 §3: the lines the AI read of a page: those past readingLimits.lines are dropped, and the reading is kept.
import * as v from "valibot";
import { readingLimits } from "./readingLimits";

export const cutLines = <const S extends v.GenericSchema>(
  line: S,
): v.SchemaWithPipe<
  readonly [v.ArraySchema<S, undefined>, v.TransformAction<v.InferOutput<S>[], v.InferOutput<S>[]>]
> =>
  v.pipe(
    v.array(line),
    v.transform((lines) => lines.slice(0, readingLimits.lines)),
  );
