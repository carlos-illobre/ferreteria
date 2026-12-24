// RF-CF-21 (S7 UI-1, SRV-1): which band the installation shows, as its server last said it with the account. The
// device remembers it (it is not secret), so a device that already knows it opens without network as usual; one
// that never heard it (null) lets nobody work until the server answers.
import { signal, type ReadonlySignal } from "@preact/signals";
import { localValue } from "@modules/ui-kit/client/storage/localValue";
import type { Installation, SignedInAccount } from "@shared/login/types";

// usual: no band; preproduction: its band; unknown: its own band (the server does not know its environment).
const installations: Installation[] = ["usual", "preproduction", "unknown"];

const KEY = "environment-band";

const remembered = (): Installation | null =>
  installations.find((one) => one === localValue.read(KEY)) ?? null;

const band = signal<Installation | null>(null);

export const environment = {
  // Read in a render, it redraws once the band is known; null: never known on this device.
  band: band as ReadonlySignal<Installation | null>,
  // At start, before any request: what this device last heard.
  recall: (): void => {
    band.value = remembered();
  },
  // Each answer about the account.
  heard: (account: SignedInAccount): void => {
    // A server that says nothing may be any of them: never taken for the shop's (S7 SRV-1).
    band.value = account.installation ?? "unknown";
    localValue.write(KEY, band.value);
  },
};
