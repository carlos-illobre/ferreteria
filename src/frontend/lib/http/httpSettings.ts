// What every request carries that lib cannot know by itself: the contract version the app was built with
// (X-Api-Version, ADR-0041 §3), what the app does when the server no longer accepts it (RF-GE-04), and how to sign
// in again when the session expired (RF-US-10): resolves true once the user is in again, so the request is
// repeated, or false when that request is not one to repeat; and what it does when the session's account was taken
// away (RF-US-31: 401 account_removed), which no sign-in over the screen brings back. The app sets them once at startup.

// An action the server refused until the person confirms who acts (403 confirm_needed), as it was sent: the same
// body and Idempotency-Key repeat it, also after the page went away to confirm and came back. actedAt is the instant
// it was first tried (the Acted-At header, RF-AU-06), kept with it so the repeat still says when the person did it.
// isPreparation: it only asks to confirm before an action that may not wait (postUnkept); once confirmed away from the
// page, there is nothing to repeat nor to say was saved.
export interface PendingAction {
  path: string;
  body: string;
  key: string;
  actedAt: string;
  isPreparation?: boolean;
}

export interface HttpSettings {
  apiVersion: number;
  // Any request answered 426, a load or a save: the app shows «Hay una versión nueva».
  onOldVersion: () => void;
  signInAgain: ((path: string) => Promise<boolean>) | null;
  onAccountRemoved: (() => void) | null;
  // RF-US-29: asks the person to confirm who acts; resolves true once they did, so the action is repeated, or false
  // when they cancelled it. The action refused comes first, then the ones of its series that go after it.
  confirmAgain: ((actions: PendingAction[]) => Promise<boolean>) | null;
}

export const httpSettings: HttpSettings = {
  apiVersion: 0,
  onOldVersion: () => undefined,
  signInAgain: null,
  onAccountRemoved: null,
  confirmAgain: null,
};
