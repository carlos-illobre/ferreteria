// RF-SC-11, RF-SC-18 (ADR-0060 §6, §7): the app follows whether the server answers and what time it is there, in a build that can go
// on without it.
import { effect } from "@preact/signals";
import { httpSettings } from "@lib/http/httpSettings";
import { offlineSales } from "@domain/Offline/offlineSales";
import { serverContact } from "@domain/Offline/serverContact";
import { watchLimit } from "./watchLimit";

// Returns how to stop.
export const watchServer = (page: Window): (() => void) => {
  if (import.meta.env.VITE_OFFLINE !== "1") return () => undefined;
  httpSettings.contact = serverContact;
  // The server answers again, whatever was asked: what waits goes (RF-SC-13). Without a timer of its own: the event channel
  // that opens again asks for the account, and that is an answer.
  const stopSending = effect(() => {
    if (!serverContact.isCut.value) void offlineSales.send();
  });
  const stopLimit = watchLimit();
  // The next page of this tab goes on from here.
  page.addEventListener("pagehide", serverContact.mark);
  return () => {
    stopSending();
    stopLimit();
  };
};
