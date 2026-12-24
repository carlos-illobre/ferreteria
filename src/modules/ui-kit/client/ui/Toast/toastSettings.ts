// ADR-0055 §2, RF-US-29: what the host tells the notices, set once at start (like httpSettings). isCancelled says
// whether a failed save is one the person chose not to confirm: nothing failed, so no notice and the screen goes back.
export const toastSettings: { isCancelled: (error: unknown) => boolean } = { isCancelled: () => false };
