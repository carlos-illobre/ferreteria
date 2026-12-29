// RNF-30: a text that is shown or printed: not empty, with a limit, and without control characters nor the ones that hide or turn
// the text around: a receipt is signed.
import * as v from "valibot";

const hidden = /[\p{Cc}\p{Cf}]/u;

export const shownText = (most: number): v.GenericSchema<string> =>
  v.pipe(
    v.string(),
    v.trim(),
    v.nonEmpty(),
    v.maxLength(most),
    v.check((words) => !hidden.test(words)),
  );
