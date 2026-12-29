// RF-SC-11 (O-3): past the limit without the server, Vender stops showing its prices by itself, with the sale in progress kept in
// the tab, and opens again when the server answers. A timer (RNF-28): no event says that time went by, that a device slept,
// or that the server is gone while nobody asks it anything. It only compares two times. Returns how to stop.
import { effect, untracked } from "@preact/signals";
import { offlineLimit } from "@domain/Offline/offlineLimit";
import { offlineSwitch } from "@domain/Offline/offlineSwitch";
import { serverContact } from "@domain/Offline/serverContact";
import { loadFailure } from "@modules/ui-kit/client/store/loadFailure";
import { findScreen } from "./findScreen";
import { screenReload } from "./screenReload";

const everyMs = 60_000;

// It asks the server first: if it answers, Vender is there again with what is true now.
const openAgain = (): void => {
  if (findScreen(location.pathname)?.id !== "sell") return;
  // The frame shows what failed until something clears it, and here nobody moves to another screen.
  loadFailure.value = null;
  screenReload.value = screenReload.peek() + 1;
};

export const watchLimit = (): (() => void) => {
  let isOver = false;
  const check = (): void => {
    const wasOver = isOver;
    isOver = offlineLimit.isPast(offlineLimit.check()) && offlineSwitch.isOn();
    if (isOver && !wasOver) openAgain();
  };
  const timer = setInterval(check, everyMs);
  const stopBack = effect(() => {
    // The band says how long is left from the first moment (RF-SC-11).
    const isCut = serverContact.isCut.value;
    untracked(offlineLimit.check);
    if (isCut || !isOver) return;
    isOver = false;
    openAgain();
  });
  return () => {
    clearInterval(timer);
    stopBack();
  };
};
