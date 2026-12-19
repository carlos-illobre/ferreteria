// RNF-29: a text the user writes or picks (a name, a supplier, a number on paper): trimmed, required and at most
// maxLength characters, so a body cannot store or make every screen re-send kilobytes of text.
import * as v from "valibot";

export const boundedText = (
  maxLength: number,
): v.SchemaWithPipe<
  readonly [
    v.StringSchema<undefined>,
    v.TrimAction,
    v.NonEmptyAction<string, undefined>,
    v.MaxLengthAction<string, number, undefined>,
  ]
> => v.pipe(v.string(), v.trim(), v.nonEmpty(), v.maxLength(maxLength));
