// RF-GE-01 RF-GE-03 RF-GE-04 RF-GE-05 RF-US-10: what the frame shows over any screen, and what sets it.
import { computed, effect, signal } from "@preact/signals";
import { HttpError } from "@lib/http/HttpError";
import { loadFailure } from "@lib/store/loadFailure";
import { waitingSends } from "@lib/ui/Toast/waitingSends";

const isOldVersion = (error: unknown): boolean => error instanceof HttpError && error.kind === "oldVersion";

// No connection (RF-GE-03), a new version (RF-GE-04), the screen that could not load (RF-GE-01) and the
// session that expired (RF-US-10). In development, ?estado= sets them too (devStates.ts).
export const frameAlerts = {
  isOffline: signal(false),
  hasNewVersion: signal(false),
  isSessionExpired: signal(false),
  // How to load the screen again (resolves true once it loaded); null while nothing failed, and for a load
  // the server refused for its version: only «Actualizar» helps then.
  loadRetry: computed(() => {
    const failure = loadFailure.value;
    return failure && !isOldVersion(failure.error) ? failure.retry : null;
  }),
};

// From the page's own events, never polling: the connection comes and goes (RF-GE-03); the page is hidden,
// maybe closing, so what waits for its «Deshacer» is sent now (ADR-0027 §3); a screen load the server refused
// for its version shows «Hay una versión nueva» (RF-GE-04, ADR-0041 §3).
export const watchFrameAlerts = (page: Window): void => {
  const connection = (): void => {
    frameAlerts.isOffline.value = !page.navigator.onLine;
  };
  connection();
  page.addEventListener("online", connection);
  page.addEventListener("offline", connection);
  page.document.addEventListener("visibilitychange", () => {
    if (page.document.visibilityState === "hidden") [...waitingSends].forEach((send) => send());
  });
  effect(() => {
    if (isOldVersion(loadFailure.value?.error)) frameAlerts.hasNewVersion.value = true;
  });
};
