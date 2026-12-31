// ADR-0055 §2, RF-US-29: what the host tells the notices, set once at start (like httpSettings). isCancelled says
// whether a failed save is one the person chose not to confirm: nothing failed, so no notice and the screen goes back.
// placeOf says where the person is (S5 UI-1): what waits or failed there goes if they can no longer open it (dropGone).
// holdWhile hears of each save, until it settles (S11 NEW-7): the host keeps the session open meanwhile, and knows whose one
// sent later is by its key. canRetry: where nobody is in (the sign-in page) a notice only says what was not saved.
// reachOf: whether a failed save may have been done all the same (S11 NEW-20): refused; failed, this try did nothing and nothing is said of one before; never left; or nobody knows. showsFailures: not while a window of the host already says them.
// unsureText: what a notice says instead of its text when the save may have been done.
export const toastSettings: {
  isCancelled: (error: unknown) => boolean;
  reachOf: (error: unknown) => "refused" | "failed" | "unsent" | "unknown";
  placeOf: () => string;
  holdWhile: (settled: Promise<void>, key?: string) => void;
  canRetry: () => boolean;
  showsFailures: () => boolean;
  unsureText: (failed: { text: string; kind?: string | undefined }) => string;
} = {
  isCancelled: () => false,
  reachOf: () => "refused",
  placeOf: () => "",
  holdWhile: () => undefined,
  canRetry: () => true,
  showsFailures: () => true,
  unsureText: ({ text }) => text,
};
