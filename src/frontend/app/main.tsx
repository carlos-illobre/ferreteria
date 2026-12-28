// The app's start: the HTTP client's settings, the session, the preferences, the frame's alerts and the first render.
import { theme } from "@modules/ui-kit/client/theme/theme";
import { httpSettings } from "@lib/http/httpSettings";
import { isCancelledRequest } from "@lib/http/isCancelledRequest";
import { toastSettings } from "@modules/ui-kit/client/ui/Toast/toastSettings";
import { syncPreferences } from "@features/settings/syncPreferences";
import { apiVersion } from "@shared/api-version";
import { render } from "preact";
import { App } from "./App";
import { demoFrame } from "./demo/demoFrame";
import { environment } from "./environment";
import { watchInstallationLook } from "./installationLook";
import { watchFrameAlerts } from "./frame/frameAlerts";
import { keptPosts } from "./keptPosts";
import { menuCounts } from "./menuCounts";
import { restoreDeepLink } from "./restoreDeepLink";
import { watchScreenErrors } from "./screenErrors";
import { preloadScreens } from "./screens";
import { session } from "./session";
import { confirmAgain } from "./confirmAgain";
import { screenPlace } from "./screenPlace";
import { signInAgain } from "./signInAgain";
import { holdWhile } from "./turns";

// ADR-0041 §3: every request says which contract the app was built with (426 once the server drops it).
httpSettings.apiVersion = apiVersion;
// RF-US-10: an expired session in the middle of a task: the sign-in over the screen, then the same request again.
httpSettings.signInAgain = signInAgain;
// RF-US-31: an account taken away: the device forgets what it kept and opens Ingreso.
httpSettings.onAccountRemoved = () => void session.leaveRemoved();
// RF-US-29: a change of power asks to confirm who acts over the screen, then goes again.
httpSettings.confirmAgain = confirmAgain;
// RF-US-29, ADR-0055 §2: a save not confirmed shows no notice; the kit's notices learn it from the HTTP client.
toastSettings.isCancelled = isCancelledRequest;
// S5 UI-1: what waits or failed is of the screen it was done on (the list a screen opens from): it goes with it.
toastSettings.placeOf = screenPlace;
// S11 NEW-7: what the person was told was done is not lost when they leave: no tab closes the session before it is sent,
// and what is kept on the device is forgotten once saved.
toastSettings.holdWhile = holdWhile;
httpSettings.onSaved = keptPosts.forget;
// RF-AN-05: an uncaught error goes to Anomalías, from the first line on.
watchScreenErrors(window);
restoreDeepLink();

const start = (): void => {
  // RF-CF-21 S7 UI-1 UI-5: the band this device last heard, also without network, and then the server's; who is signed
  // in (without a session, Ingreso) and the menu's numbers.
  void environment.start(window);
  watchInstallationLook(document);
  void session.load().then(() => menuCounts.load());
  // ADR-0031 §7: the first frame uses the device's copy of the preferences; the user's come from the server.
  void syncPreferences(theme);
  // RF-GE-03 RF-GE-04 RF-GE-05: the frame follows the connection, the page and the server's version.
  watchFrameAlerts(window);
  const root = document.getElementById("app");
  if (root) render(<App />, root);
  // The screens loaded apart are fetched once the first one is up: moving to them is then immediate.
  requestIdleCallback(preloadScreens);
  // ADR-0036: the frame opens from the service worker's cache, also without network (production build only).
  if (import.meta.env.PROD) void navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`);
};

// The sample phone of the computer's Ingreso starts once its invented data is in place.
if (demoFrame.isOn) void demoFrame.start().then(start);
else start();
