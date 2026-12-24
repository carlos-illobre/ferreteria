// RF-US-33 RF-US-29 RF-US-02: a fingerprint is registered only right after Google, and a phone without a session has to
// sign in, so in the middle of something the phone may have to go to Google, which leaves the page. What it was doing is
// remembered in this tab, once: the screen it was on, or the computer's code it read (its public id, which opens nothing
// and lasts a minute). Never a change: it is made again by hand.
import * as v from "valibot";
import { sessionValue } from "@modules/ui-kit/client/storage/sessionValue";
import { getGoogleSignIn } from "./api";

const KEY = "login-google-back";
const backSchema = v.union([
  v.object({ path: v.pipe(v.string(), v.startsWith("/")) }),
  v.object({ code: v.string() }),
]);

export type GoogleBack = v.InferOutput<typeof backSchema>;

const parsed = (kept: string | null): unknown => {
  try {
    return JSON.parse(kept ?? "null");
  } catch {
    return null;
  }
};

export const googleTrip = {
  // To Google, to come back to that screen of the app, or to that computer's code.
  start: (back: GoogleBack): void => {
    sessionValue.write(KEY, JSON.stringify(back));
    void getGoogleSignIn("phone");
  },
  // Where to go on once in, once; null: the first screen, as always.
  back: (): GoogleBack | null => {
    const kept = v.safeParse(backSchema, parsed(sessionValue.read(KEY)));
    sessionValue.write(KEY, null);
    return kept.success ? kept.output : null;
  },
};
