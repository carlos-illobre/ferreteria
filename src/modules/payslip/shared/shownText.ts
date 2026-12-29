// RNF-30: a text that is shown or printed, as everybody writes it: letters of our alphabet, numbers and the usual signs, with a limit and
// something to read in it. Nothing hidden, nothing that turns the text around and no letter that only looks like another: a receipt is
// signed.
import * as v from "valibot";

const usual = /^[\p{Script=Latin}\d .,;:'’"“”«»()/&°+\-–_#%@!¡¿?$*=~]+$/u;

export const shownText = (most: number): v.GenericSchema<string> =>
  v.pipe(
    v.string(),
    v.maxLength(most * 4),
    v.transform((typed) =>
      typed
        .normalize("NFC")
        .replace(/\p{Zs}+/gu, " ")
        .trim(),
    ),
    v.maxLength(most),
    v.check((words) => usual.test(words) && /[\p{L}\d]/u.test(words)),
  );
