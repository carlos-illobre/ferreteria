import { signal } from "@preact/signals";

// What the frame shows over any screen: no connection (RF-GE-03), a new version (RF-GE-04), the screen
// that could not load (RF-GE-01) and the session that expired (RF-US-10). E1 sets them from the network;
// in development, ?estado= (devStates.ts).
export const frameAlerts = {
  isOffline: signal(false),
  hasNewVersion: signal(false),
  isSessionExpired: signal(false),
  // How to load the screen again (resolves true once it loaded); null while nothing failed.
  loadRetry: signal<(() => Promise<boolean>) | null>(null),
};
