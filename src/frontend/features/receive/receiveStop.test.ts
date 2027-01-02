// «Dejar de leer» a delivery note, and a reading nobody waits for any more (CU-13, RF-GE-07, RF-GE-09; ADR-0034 §9).
import { describe, expect, it, vi } from "vitest";
import * as api from "./api";
import { receivingOf } from "./receivingOf";
import { glue, pliers, reads, tape, texts, textsOf, wrench } from "./receiveTestReading";
import { loaded, resetEachTest } from "./receiveTestStore";

vi.mock("./mocks/api", { spy: true });
resetEachTest();

describe("«Dejar de leer»", () => {
  it("RF-GE-09: what was read stays; «Reintentar» joins the same reading, asked once", async () => {
    const store = await loaded();
    const reading = reads(store);
    reading.see([wrench, glue]);
    store.stopReading.value?.();
    expect([texts(store), store.step.value, store.sheet.value]).toEqual([
      textsOf(wrench, glue),
      "verify",
      "cut",
    ]);
    reading.see([tape]);
    expect(texts(store)).toEqual(textsOf(wrench, glue));
    const retried = store.read();
    expect(texts(store)).toEqual(textsOf(wrench, glue, tape));
    await reading.ends();
    await retried;
    expect([texts(store).length, store.sheet.value, store.readingId.value]).toEqual([4, "read", "r1"]);
    expect(api.readDeliveryNote).toHaveBeenCalledTimes(1);
  });

  it("RF-GE-07: read once nobody waits, it is kept to be confirmed or discarded with the note", async () => {
    const store = await loaded();
    const reading = reads(store);
    reading.see([wrench]);
    store.stopReading.value?.();
    await reading.ends();
    expect([store.readingId.value, texts(store)]).toEqual(["r1", textsOf(wrench)]);
    store.keep();
    expect(receivingOf(store).reading).toEqual({ readingId: "r1", isCorrected: false });
  });

  it("RF-GE-07: left, confirmed or with another photo, a late reading is discarded", async () => {
    const left = await loaded();
    const first = reads(left);
    left.leave();
    await first.ends({ readingId: "late-1" });
    expect([left.readingId.value, left.lines.value]).toEqual([null, []]);
    const store = await loaded();
    const second = reads(store);
    second.see([wrench]);
    store.stopReading.value?.();
    store.keep();
    store.confirm(vi.fn());
    await second.ends({ readingId: "late-2" });
    const other = await loaded();
    const third = reads(other);
    third.see([wrench]);
    other.retake();
    const fourth = reads(other, new Blob(["otra"]));
    await third.ends({ readingId: "late-3" });
    await fourth.ends({ readingId: "r4" });
    expect(other.readingId.value).toBe("r4");
    expect(vi.mocked(api.discardReading).mock.calls.flat()).toEqual(["late-1", "late-2", "late-3"]);
  });

  it("RF-GE-07: one that comes while the same photo is read again waits for that one; and with no id, nothing", async () => {
    const store = await loaded();
    const reading = reads(store);
    store.stopReading.value?.();
    const retried = store.read();
    await reading.ends({ readingId: null });
    await retried;
    expect([store.sheet.value, store.readingId.value]).toEqual(["read", null]);
    expect(api.discardReading).not.toHaveBeenCalled();
  });

  it("RF-GE-09: with nothing read it goes on by hand, and nothing typed is lost when it is read", async () => {
    const store = await loaded();
    const reading = reads(store);
    store.stopReading.value?.();
    expect([store.isManual.value, store.sheet.value, store.confirmStop.value]).toEqual([
      true,
      "cut",
      "Primero elegí el proveedor.",
    ]);
    store.supplier.value = "3GE";
    store.setNumber("R-1");
    store.addLine({ id: "p9", name: "Martillo", listPrice: 9000 } as never);
    expect(store.confirmStop.value).toBeNull();
    const retried = store.read();
    await reading.ends();
    await retried;
    expect([store.supplier.value, store.note.value?.number]).toEqual(["3GE", "R-1"]);
    expect(texts(store)).toEqual(["", ...textsOf(wrench, glue, tape, pliers)]);
  });
});
