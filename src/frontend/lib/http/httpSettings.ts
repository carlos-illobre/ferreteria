// What every request carries that lib cannot know by itself: the contract version the app was built with
// (X-Api-Version, ADR-0041 §3), what the app does when the server no longer accepts it (RF-GE-04), and how to sign
// in again when the session expired (RF-US-10): resolves true once the user is in again, so the request is
// repeated, or false when that request is not one to repeat; and what it does when the session's account was taken
// away (RF-US-31: 401 account_removed), which no sign-in over the screen brings back. The app sets them once at startup.

export interface HttpSettings {
  apiVersion: number;
  // Any request answered 426, a load or a save: the app shows «Hay una versión nueva».
  onOldVersion: () => void;
  signInAgain: ((path: string) => Promise<boolean>) | null;
  onAccountRemoved: (() => void) | null;
  // RF-US-29: asks the person to confirm who acts when the server keeps an action until then (403 confirm_needed);
  // resolves true once they did, so the action is repeated as it was, or false when they cancelled it.
  // step: what it has to be for, when only a confirmation of it will do.
  confirmAgain: ((step?: string) => Promise<boolean>) | null;
  // Every request says whether the server answered, with the time it gave (ADR-0060 §7); null: nobody listens.
  contact: { onAnswer: (date: string | null) => void; onSilence: () => void } | null;
  // S11 NEW-13: who is in on this page (accountMark), undefined once they left; null until it is known.
  whoActs: () => string | null | undefined;
}

export const httpSettings: HttpSettings = {
  apiVersion: 0,
  onOldVersion: () => undefined,
  signInAgain: null,
  onAccountRemoved: null,
  confirmAgain: null,
  whoActs: () => null,
  contact: null,
};
