// RF-CF-21 (S7 UI-1, UI-5, SRV-1): which band the installation shows, as its server last said it, with or without a
// session. The device remembers it (it is not secret), so a device that already knows it opens without network as
// usual; one that never heard it (null) lets nobody work until the server answers, and asks again when the connection
// comes back and when the page is in sight again.
import { signal, type ReadonlySignal } from "@preact/signals";
import { localValue } from "@modules/ui-kit/client/storage/localValue";
import { getInstallation } from "@features/login/api";
import type { Installation } from "@shared/login/types";

// usual: no band; preproduction: its band; unknown: its own band (the server does not know its environment).
const installations: Installation[] = ["usual", "preproduction", "unknown"];

const KEY = "environment-band";

const remembered = (): Installation | null =>
  installations.find((one) => one === localValue.read(KEY)) ?? null;

const band = signal<Installation | null>(null);
// Whether the server was asked once on this page (answered or not): until then a device that never knew draws nothing.
const isAsked = signal(false);

const ask = async (): Promise<void> => {
  try {
    band.value = (await getInstallation()).installation;
    localValue.write(KEY, band.value);
  } catch {
    // Without an answer the device keeps what it knew; the next connection or look at the page asks again.
  }
  isAsked.value = true;
};

export const environment = {
  // Read in a render, it redraws once the band is known; null: never known on this device.
  band: band as ReadonlySignal<Installation | null>,
  isAsked: isAsked as ReadonlySignal<boolean>,
  // At start: what this device last heard, then the server, again on every new connection and look at the page.
  start: (page: Window): Promise<void> => {
    band.value = remembered();
    page.addEventListener("online", () => void ask());
    page.document.addEventListener("visibilitychange", () => {
      if (page.document.visibilityState === "visible") void ask();
    });
    return ask();
  },
  ask,
};
