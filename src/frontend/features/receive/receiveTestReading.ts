// Tests only (ADR-0046): a delivery note being read, told stage by stage; its test mocks ./mocks/api.
import { vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import type { ReadingStage } from "@shared/reading/types";
import type { ReadDeliveryNote, ReceivedLine, SeenNoteLine } from "@shared/receive/types";
import * as api from "./api";
import { erpaDeliveryNote } from "./mocks/erpaDeliveryNote";
import type { ReceiveStore } from "./ReceiveContext";
import { loaded, photo } from "./receiveTestStore";

type Four = [ReceivedLine, ReceivedLine, ReceivedLine, ReceivedLine];
export const [wrench, glue, tape, pliers] = erpaDeliveryNote.lines as Four;
const { supplier, number, date, takenAt } = erpaDeliveryNote;
export const head = { supplier, number, date, takenAt };
// In the open order, and not brought.
export const missing: ReceivedLine = { ...glue, productId: "p8", readText: "", quantity: 0 };

interface Reading {
  tell: (stage: ReadingStage<SeenNoteLine>) => void;
  see: (lines: ReceivedLine[], head?: Partial<SeenNoteLine>) => void;
  ends: (note?: Partial<ReadDeliveryNote>) => Promise<void>;
  breaks: () => Promise<void>;
}

// One under way; without a photo, «Reintentar».
export const reads = (store: ReceiveStore, file: Blob | null = photo): Reading => {
  const listening: Reading["tell"][] = [];
  const settle: [(note: ReadDeliveryNote) => void, (error: Error) => void][] = [];
  const answer = new Promise<ReadDeliveryNote>((resolve, reject) => void settle.push([resolve, reject]));
  vi.mocked(api.readDeliveryNote).mockImplementationOnce((_, onStage) => {
    listening.push(onStage);
    return answer;
  });
  const done = store.read(file ?? undefined);
  const tell: Reading["tell"] = (stage) => listening.forEach((hear) => hear(stage));
  let count = 0;
  return {
    tell,
    see: (lines, other = {}) =>
      lines.forEach((line) =>
        tell({ stage: "element", element: { ...head, ...other, line }, count: (count += 1) }),
      ),
    ends: (note = {}) => (
      settle.forEach(([resolve]) => resolve({ ...erpaDeliveryNote, readingId: "r1", ...note })),
      done
    ),
    breaks: () => (settle.forEach(([, reject]) => reject(httpFailure("saveFailed"))), done),
  };
};
export const again = (store: ReceiveStore): Reading => reads(store, null);

export const texts = (store: ReceiveStore): string[] => store.lines.value.map(({ readText }) => readText);
export const textsOf = (...lines: ReceivedLine[]): string[] => lines.map(({ readText }) => readText);

// One cut with these lines read.
export const cutWith = async (...lines: ReceivedLine[]): Promise<ReceiveStore> => {
  const store = await loaded();
  const reading = reads(store);
  reading.see(lines);
  await reading.breaks();
  return store;
};
