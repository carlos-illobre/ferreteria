// RF-GE-01 RF-GE-03 RF-GE-04 RF-GE-05 RF-US-10: what the frame shows over any screen, and what sets it.
import { computed, effect, signal } from "@preact/signals";
import { HttpError } from "@lib/http/HttpError";
import { httpSettings } from "@lib/http/httpSettings";
import { loadFailure } from "@modules/ui-kit/client/store/loadFailure";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";

const isOldVersion = (error: unknown): boolean => error instanceof HttpError && error.kind === "oldVersion";

// RF-US-22 RF-US-23 RF-US-28: what the screen shows instead when a permission is missing: a screen the person may
// not open, or an account without roles; with the roles that have it (null: not known) and who can give them, by
// name.
export type Lacking =
  { kind: "screen"; roles: string[] | null; people: string[] } | { kind: "noRoles"; people: string[] };

// RF-US-29: confirming who makes a change of power: asked, back from Google ready to save, or back with another
// Google account.
export type PowerConfirm = "ask" | "ready" | "otherAccount";

// No connection (RF-GE-03), a new version (RF-GE-04), the screen that could not load (RF-GE-01), the
// session that expired (RF-US-10), a missing permission (RF-US-22) and a change of power to confirm (RF-US-29).
// In development, ?estado= sets them too (devStates.ts); lacking, set, goes over what the permissions say
// (app/lackingOf.ts).
export const frameAlerts = {
  isOffline: signal(false),
  hasNewVersion: signal(false),
  isSessionExpired: signal(false),
  lacking: signal<Lacking | null>(null),
  powerConfirm: signal<PowerConfirm | null>(null),
  // How to load the screen again (resolves true once it loaded); null while nothing failed, and for a load
  // the server refused for its version: only «Actualizar» helps then.
  loadRetry: computed(() => {
    const failure = loadFailure.value;
    return failure && !isOldVersion(failure.error) ? failure.retry : null;
  }),
};

// From the page's own events, never polling: the connection comes and goes (RF-GE-03); the page is hidden,
// maybe closing, so what waits for its «Deshacer» is sent now (ADR-0027 §3); any request the server refused
// for its version, a load or a save, shows «Hay una versión nueva» (RF-GE-04, ADR-0041 §3).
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
  httpSettings.onOldVersion = () => (frameAlerts.hasNewVersion.value = true);
  // RF-GE-04: with a new version no save can work until «Actualizar»; its «Reintentar» would only fail again.
  effect(() => {
    const toasts = toastList.value;
    if (frameAlerts.hasNewVersion.value && toasts.some(({ failure }) => failure))
      toastList.value = toasts.filter(({ failure }) => !failure);
  });
};
