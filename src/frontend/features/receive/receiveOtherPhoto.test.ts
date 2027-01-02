// A delivery note read again after a cut, from the same photo or another (CU-13, RF-GE-09; ADR-0034 §9): no line is lost in silence.
import { describe, expect, it, vi } from "vitest";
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

const other = new Blob(["otra foto"]);
const all = [wrench, glue, tape, pliers];
const drill = { ...tape, productId: "p5", readText: "TALADRO 13MM", quantity: 1, price: 90000 };

describe("read again", () => {
  it("RF-GE-09: each line takes its own place, and the quantity the person corrected stays", async () => {
    const store = await cutWith(wrench, glue);
    store.stepLine(0, 1);
    const ids = store.lines.value.map(({ id }) => id);
    await again(store).ends();
    expect(texts(store)).toEqual(textsOf(...all));
    expect(store.lines.value.slice(0, 2).map(({ id }) => id)).toEqual(ids);
    expect(store.lines.value[0]?.quantity).toBe(6);
    expect(receivingOf(store).reading?.isCorrected).toBe(true);
  });

  it("RF-GE-09: cut again sooner, there are no fewer", async () => {
    const store = await cutWith(wrench, glue);
    const reading = again(store);
    reading.see([wrench]);
    await reading.breaks();
    expect([texts(store), store.sheet.value]).toEqual([textsOf(wrench, glue), "cut"]);
    await again(store).breaks();
    expect([texts(store), store.sheet.value]).toEqual([textsOf(wrench, glue), "cut"]);
  });

  it("RF-GE-09: in doubt both stay, and the new one says so", async () => {
    const store = await cutWith(wrench);
    const doubtful = { ...wrench, readText: "LLAVE AJUSTABLE 8", quantity: 2 };
    const reading = again(store);
    reading.see([doubtful]);
    await reading.breaks();
    expect(store.lines.value.map(({ mayRepeat }) => mayRepeat)).toEqual([false, true]);
  });

  it("RF-CO-07: an ordered product a line kept brings is not missing", async () => {
    const store = await cutWith(wrench);
    await again(store).ends({ lines: [wrench, { ...missing, productId: wrench.productId }] });
    expect(texts(store)).toEqual(textsOf(wrench));
  });
});

describe("another photo", () => {
  it("RF-GE-09: of the same note, it completes it; meanwhile its lines wait, and there is a way back", async () => {
    const store = await cutWith(wrench, glue);
    store.retake();
    expect([store.step.value, texts(store)]).toEqual(["photo", textsOf(wrench, glue)]);
    store.back();
    expect(store.step.value).toBe("verify");
    store.keep();
    store.retake();
    await reads(store, other).ends();
    expect([texts(store), store.dropped.value]).toEqual([textsOf(...all), 0]);
  });

  it("RF-GE-09: of another note, only its lines stay, and how many went is said; the ones typed stay", async () => {
    const store = await cutWith(wrench, glue);
    store.keep();
    store.addLine({ id: "p9", name: "Martillo", listPrice: 9000 } as never);
    store.retake();
    await reads(store, other).ends({ lines: [drill] });
    expect([texts(store), store.dropped.value, store.sheet.value]).toEqual([["", "TALADRO 13MM"], 2, "read"]);
  });

  it("RF-CO-02 RF-CO-07: of another note that does not say whose it is, nor supplier, number nor order of the one before", async () => {
    const store = await cutWith(wrench, glue);
    expect(store.order.value).not.toBeNull();
    store.retake();
    await reads(store, other).ends({ lines: [drill], supplier: "", number: "" });
    expect([store.supplier.value, store.note.value?.number, store.order.value]).toEqual(["", "", null]);
  });

  it("RF-CO-02: the supplier picked by hand is of the note it was picked for", async () => {
    const store = await loaded();
    const first = reads(store, photo);
    first.see([wrench], { supplier: "" });
    await first.breaks();
    store.supplier.value = "ERPA";
    store.retake();
    await reads(store, other).ends({ lines: [drill], supplier: "3GE" });
    expect(store.supplier.value).toBe("3GE");
  });

  it("RF-CO-02: of another supplier, even cut, the lines of both are never together", async () => {
    const store = await cutWith(wrench, glue);
    store.retake();
    const reading = reads(store, other);
    reading.see([drill], { supplier: "3GE" });
    await reading.breaks();
    expect([texts(store), store.supplier.value, store.dropped.value]).toEqual([["TALADRO 13MM"], "3GE", 2]);
  });

  it("RF-GE-09: what a photo does not say again stays as it was read before", async () => {
    const store = await cutWith(wrench, glue);
    await again(store).ends({ supplier: "", number: "" });
    expect([store.supplier.value, store.note.value?.number]).toEqual(["ERPA", "0003-00012457"]);
  });

  it("RF-GE-07: «Sacar otra» while it is read keeps what came; once read whole, it starts again", async () => {
    const store = await cutWith();
    const reading = reads(store, photo);
    reading.see([wrench]);
    store.retake();
    expect([store.step.value, texts(store)]).toEqual(["photo", textsOf(wrench)]);
    await reading.ends();
    expect(store.step.value).toBe("photo");
    await reads(store, other).ends();
    store.retake();
    expect([store.step.value, texts(store), store.sheet.value]).toEqual(["photo", [], "none"]);
  });
});
