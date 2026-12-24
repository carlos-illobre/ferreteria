// ADR-0055 §2, RF-US-29: what the host tells the notices, set once at start (like httpSettings). isCancelled says
// whether a failed save is one the person chose not to confirm: nothing failed, so no notice and the screen goes back.
// placeOf says where the person is (S5 UI-1): what waits or failed there goes if they can no longer open it (dropGone).
export const toastSettings: { isCancelled: (error: unknown) => boolean; placeOf: () => string } = {
  isCancelled: () => false,
  placeOf: () => "",
};
