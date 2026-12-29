// RNF-30: a text that is shown or printed, as everybody writes it: the letters of our languages, numbers and the usual signs, with a
// limit and something to read in it. Nothing hidden, nothing that turns the text around and no letter that only looks like another: a
// receipt is signed. All of them are in the receipt's font (server/shownText.test.ts).
import * as v from "valibot";
import { typedWrong } from "./typedWrong";

// Latin letters with their accents, but the ones that are two drawn as one (ĳ, ŀ, ŉ) and the seven the font
// does not have.
const letters = "A-Za-zªºÀ-ÖØ-öø-ēĖ-īĮ-ıĴ-ķĹ-ľŁ-ňŊ-ōŐ-žƠơƯưȘ-țẠ-ỹ";
const usual = new RegExp(`^[${letters}\\d .,;:'’"“”«»()/&°+\\-–_#%@!¡¿?$*=~]+$`, "u");
const readable = new RegExp(`[${letters}\\d]`, "u");

// An accent key typed for an apostrophe is one; odd spaces are a space.
const asWritten = (typed: string): string =>
  typed
    .normalize("NFC")
    .replace(/[´`]/g, "'")
    .replace(/\p{Zs}+/gu, " ")
    .trim();

export const shownText = (most: number): v.GenericSchema<string> =>
  v.pipe(
    v.string(),
    v.maxLength(most * 4),
    v.transform(asWritten),
    v.nonEmpty(),
    v.maxLength(most),
    v.check((words) => usual.test(words) && readable.test(words), typedWrong),
  );
