// RF-GE-01, ADR-0028 §7: the screen load that failed, for the frame to show.
import { signal } from "@preact/signals";

export interface LoadFailure {
  // What failed: an HttpError from lib/http once the screen's api.ts talks to the backend.
  error: unknown;
  // Loads the screen again; resolves true once it loaded (a new failure replaces this one).
  retry: () => Promise<boolean>;
}

// The screen load that failed last (ADR-0028 §7, RF-GE-01), set by useLoaded: the frame shows «no se pudo
// cargar» with «Reintentar», or what the error's kind calls for, in one place (app/frame/ScreenLoadFailed), and
// clears it once the screen loads or the user moves to another one. null while nothing failed.
export const loadFailure = signal<LoadFailure | null>(null);
