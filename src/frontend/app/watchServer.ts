// RF-SC-11, RF-SC-18 (ADR-0060 §6, §7): the app follows whether the server answers and what time it is there, in a build that can go
// on without it.
import { httpSettings } from "@lib/http/httpSettings";
import { serverContact } from "@domain/Offline/serverContact";

export const watchServer = (page: Window): void => {
  if (import.meta.env.VITE_OFFLINE !== "1") return;
  httpSettings.contact = serverContact;
  // The next page of this tab goes on from here.
  page.addEventListener("pagehide", serverContact.mark);
};
