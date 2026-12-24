// RF-CF-21 (S7 UI-1, SRV-1): which band the installation shows, as its server last said it with the account. The
// device remembers it (it is not secret), so a device that already knows it opens without network as usual; one
// that never heard it (null) lets nobody work until the server answers.
import { signal, type ReadonlySignal } from "@preact/signals";
import { localValue } from "@modules/ui-kit/client/storage/localValue";
import type { SignedInAccount } from "@shared/login/types";

// none: production or tests; preproduction: its band; unrecognized: the server names an environment it does not know.
export const environmentBands = ["none", "preproduction", "unrecognized"] as const;

export type EnvironmentBand = (typeof environmentBands)[number];

const KEY = "environment-band";

const remembered = (): EnvironmentBand | null =>
  environmentBands.find((band) => band === localValue.read(KEY)) ?? null;

export const bandOf = (account: SignedInAccount): EnvironmentBand =>
  account.isPreproduction ? "preproduction" : "none";

const band = signal<EnvironmentBand | null>(null);

export const environment = {
  // Read in a render, it redraws once the band is known; null: never known on this device.
  band: band as ReadonlySignal<EnvironmentBand | null>,
  // At start, before any request: what this device last heard.
  recall: (): void => {
    band.value = remembered();
  },
  // Each answer about the account.
  heard: (account: SignedInAccount): void => {
    band.value = bandOf(account);
    localValue.write(KEY, band.value);
  },
};
