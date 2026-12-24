// Tests only: the store of Recepción loaded from the mocks (ADR-0046 «Stores del frontend»), each test from the
// same screen: the photo, nothing read.
import { signal } from "@preact/signals";
import { afterEach, beforeEach, vi } from "vitest";
import { openAnomalyCount } from "@domain/Anomaly/openAnomalyCount";
import { receivedInvoices } from "@domain/mocks/receivedInvoices";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import { erpaDeliveryNote } from "./mocks/erpaDeliveryNote";
import * as api from "./api";
import { createReceive } from "./createReceive";
import type { ReceiveStore } from "./ReceiveContext";
import { receiveActions } from "./receiveActions";

export const loaded = async (): Promise<ReceiveStore> => {
  const receive = createReceive({ data: await api.getReceiveData(), paper: null, products: signal([]) });
  return { ...receive, ...receiveActions(receive) };
};
export const photo = new Blob(["remito"], { type: "image/webp" });

// The photo read: ERPA's delivery note, as the reading «r1».
export const read = async (store: ReceiveStore): Promise<void> => {
  vi.mocked(api.readDeliveryNote).mockResolvedValueOnce({ ...erpaDeliveryNote, readingId: "r1" });
  await store.read(photo);
};

// The 5 s of «Deshacer» go by: what was confirmed is sent.
export const sent = async (): Promise<void> => {
  await vi.advanceTimersByTimeAsync(5000);
};

// Each test file of the store calls it once, after vi.mock("./mocks/api", { spy: true }).
export const resetEachTest = (): void => {
  beforeEach(() => {
    vi.useFakeTimers();
    openAnomalyCount.value = 4;
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.clearAllMocks();
    toastList.value = [];
    receivedInvoices.value = [];
    waitingSends.clear();
  });
};
