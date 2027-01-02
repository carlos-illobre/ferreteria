// The delivery note seen while its photo is read (CU-13 step 2, RF-CO-02, RF-GE-07, RF-GE-09; ADR-0034 §9).
import { describe, expect, it, vi } from "vitest";
import { aiSpend } from "@domain/ReceiptUpload/aiSpend";
import * as api from "./api";
import { erpaDeliveryNote } from "./mocks/erpaDeliveryNote";
import { isLocked, isWaiting } from "./noteSheet";
import { receivingOf } from "./receivingOf";
import {
  again,
  cutWith,
  glue,
  missing,
  pliers,
  reads,
  tape,
  texts,
  textsOf,
  wrench,
} from "./receiveTestReading";
import { loaded, photo, resetEachTest } from "./receiveTestStore";

vi.mock("./mocks/api", { spy: true });
resetEachTest();

const WAIT = "Esperá a que se termine de leer el remito o tocá «Dejar de leer».";

describe("while it is read", () => {
  it("RF-CO-02: each line comes when it is read, locked, with its supplier, and nothing can be confirmed", async () => {
    const store = await loaded();
    const reading = reads(store);
    reading.tell({ stage: "sending", sent: 1, total: 4 });
    expect([store.step.value, store.stage.value]).toEqual(["reading", { kind: "sending", percent: 25 }]);
    reading.tell({ stage: "looking" });
    expect([texts(store), store.confirmStop.value]).toEqual([[], WAIT]);
    reading.see([wrench, glue]);
    expect([texts(store), store.stage.value]).toEqual([textsOf(wrench, glue), { kind: "reading", count: 2 }]);
    expect([store.supplier.value, store.order.value?.id, store.note.value?.number]).toEqual([
      "ERPA",
      "P-0042",
      erpaDeliveryNote.number,
    ]);
    expect(store.lines.value.map((line) => isLocked(store, line))).toEqual([true, true]);
    expect(store.confirmStop.value).toBe(WAIT);
    const ids = store.lines.value.map(({ id }) => id);
    await reading.ends();
    expect(store.lines.value.slice(0, 2).map(({ id }) => id)).toEqual(ids);
    expect([texts(store), store.step.value, store.sheet.value, store.confirmStop.value]).toEqual([
      textsOf(wrench, glue, tape, pliers),
      "verify",
      "read",
      null,
    ]);
    expect(store.lines.value.some((line) => isLocked(store, line))).toBe(false);
    expect([store.note.value?.invoice, isWaiting(store)]).toEqual([erpaDeliveryNote.invoice, false]);
    expect(receivingOf(store).reading).toEqual({ readingId: "r1", isCorrected: false });
  });

  it("RF-CO-07: what was ordered and did not come follows at the end, read from nothing", async () => {
    const store = await loaded();
    await reads(store).ends({ lines: [wrench, missing] });
    expect(store.lines.value.map(({ productId, quantity }) => [productId, quantity])).toEqual([
      [wrench.productId, 5],
      ["p8", 0],
    ]);
    expect(receivingOf(store).reading?.isCorrected).toBe(false);
  });

  it("RF-CO-02: what it does not say is left to fill in", async () => {
    const store = await loaded();
    reads(store).see([wrench], { supplier: "", number: "" });
    expect([store.supplier.value, store.note.value?.number]).toEqual(["", ""]);
  });

  it("RF-GE-10: with no AI chosen it only waits for the photo to be kept", async () => {
    const store = await loaded();
    aiSpend.value = "notChosen";
    const reading = reads(store);
    expect(store.confirmStop.value).toBe("Esperá a que se guarde la foto.");
    await reading.ends({ lines: [] });
    aiSpend.value = "ok";
    expect([store.isManual.value, store.sheet.value]).toEqual([true, "none"]);
  });
});

describe("cut", () => {
  it("RF-GE-09: it is never confirmed until the person says so", async () => {
    const store = await cutWith(wrench, glue);
    expect([texts(store), store.step.value, store.isManual.value]).toEqual([
      textsOf(wrench, glue),
      "verify",
      false,
    ]);
    expect([store.confirmStop.value, isWaiting(store)]).toEqual([
      "La lectura se cortó: primero tocá «Reintentar» o «Dejar lo leído».",
      true,
    ]);
    store.keep();
    expect([store.confirmStop.value, isWaiting(store)]).toEqual([null, true]);
  });

  it("RF-GE-09: before any line, it was not read", async () => {
    const store = await cutWith();
    expect([store.step.value, store.sheet.value]).toEqual(["failed", "none"]);
    await again(store).ends();
    expect(store.step.value).toBe("verify");
    expect(vi.mocked(api.readDeliveryNote).mock.calls.map(([file]) => file)).toEqual([photo, photo]);
  });
});
