// RF-GE-19 ADR-0030 §3: the phone may have missed the end of the ask its camera is open for (it was locked, or without
// network). The presence comes when a channel opens, and a computer that still wants the photo repeats its ask then
// (usePhonePhoto): with a computer connected that says nothing in a moment, that ask is over.
import { listenPresence } from "./linkedPhoneApi";

const answerMs = 4000;

// Watched anew at each ask heard.
export const watchAskOver = (onOver: () => void): (() => void) => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  // The last presence, already known, comes at once: it says nothing new.
  let isStarting = true;
  const stop = listenPresence(({ isComputerConnected }) => {
    if (isStarting) return;
    clearTimeout(timer);
    if (isComputerConnected) timer = setTimeout(onOver, answerMs);
  });
  isStarting = false;
  return () => {
    clearTimeout(timer);
    stop();
  };
};
