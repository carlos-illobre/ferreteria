// RF-US-33 RF-US-29: a fingerprint is registered only right after Google, so in the middle of confirming a change the
// phone may have to sign in with Google again, which leaves the page. What it was doing is remembered in this tab, once:
// the screen it was on, or that it was reading a computer's code. Never the change itself: it is made again by hand.
import { sessionValue } from "@modules/ui-kit/client/storage/sessionValue";
import { getGoogleSignIn } from "./api";

const KEY = "login-google-back";
const SCAN = "scan";

export const googleTrip = {
  // To Google, to come back to that screen of the app, or to the camera that reads the computer's code.
  start: (back: "scan" | { path: string }): void => {
    sessionValue.write(KEY, back === "scan" ? SCAN : back.path);
    void getGoogleSignIn("phone");
  },
  // Where to go once in, once; null: the first screen, as always.
  back: (): "scan" | { path: string } | null => {
    const back = sessionValue.read(KEY);
    sessionValue.write(KEY, null);
    if (back === SCAN) return "scan";
    return back?.startsWith("/") ? { path: back } : null;
  },
};
