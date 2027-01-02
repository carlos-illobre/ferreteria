// The store of a sheet on its way (CU-04, RF-LP-20, RF-LP-21, ADR-0067 §7; ADR-0046 «Stores del frontend»): each way of answering, what comes next.
import { h } from "preact";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { runHook } from "@modules/ui-kit/client/store/runHook";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import type { SheetQuestion } from "@shared/lists/sheetPathTypes";
import * as api from "./api";
import { showNewSheet } from "./mocks/sheetPathApi";
import { PathContext } from "./PathContext";
import { openedPath, questionIn, settled } from "./pathTestStore";
import { usePath } from "./usePath";

vi.mock("./mocks/api", { spy: true });

const key = expect.any(String) as string;

beforeEach(() => showNewSheet("supplier"));
afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

describe("answering (RF-LP-21)", () => {
  it("every piece of its screen reads the same store", async () => {
    const store = await openedPath();
    expect(runHook(usePath, (inner) => h(PathContext.Provider, { value: store }, inner))).toBe(store);
  });

  it("one tap answers and the next question comes; after the last one, it waits to be imported", async () => {
    const store = await openedPath();
    for (const [option, next] of [
      ["new", "price"],
      ["4", "vat"],
    ] as const) {
      store.choose(option);
      expect(store.sending.value).toBe(option);
      await settled(store);
      expect(questionIn(store.path.value).id).toBe(next);
    }
    store.choose("without");
    await settled(store);
    expect(store.path.value.step.kind).toBe("importing");
  });

  it("touched twice, it is sent once", async () => {
    const store = await openedPath();
    store.choose("new");
    store.choose("known-1");
    await settled(store);
    expect(api.answerSheet).toHaveBeenCalledTimes(1);
  });

  it("«Ninguno de estos» is told in a few words", async () => {
    showNewSheet("price");
    const store = await openedPath();
    store.told.value = "  Es el de Lista menos el 30 %  ";
    store.tell();
    await settled(store);
    const answer = { kind: "other", text: "Es el de Lista menos el 30 %" };
    expect(api.answerSheet).toHaveBeenCalledWith(expect.objectContaining({ answer }), key);
    expect(store.told.value).toBeNull();
  });

  it("nothing written is no answer of its own", async () => {
    const store = await openedPath();
    store.tell();
    await settled(store);
    const answer = { kind: "other", text: "" };
    expect(api.answerSheet).toHaveBeenCalledWith(expect.objectContaining({ answer }), key);
  });

  it("the cell pointed at goes with its tab, its row and its column in the file", async () => {
    showNewSheet("price");
    const store = await openedPath();
    store.usePointed();
    expect(api.answerSheet).not.toHaveBeenCalled();
    store.pointed.value = 5;
    store.usePointed();
    await settled(store);
    const answer = { kind: "cell", tab: "Lista", row: 12, column: 5 };
    expect(api.answerSheet).toHaveBeenCalledWith(expect.objectContaining({ answer }), key);
    expect(store.pointed.value).toBeNull();
  });

  it("without a piece of the sheet, or its row, there is nothing to point at", async () => {
    const store = await openedPath("down");
    store.pointed.value = 1;
    store.usePointed();
    const path = (await openedPath("unanswered")).path.value;
    const question = questionIn(path);
    const piece = { ...(question.piece as NonNullable<SheetQuestion["piece"]>), onRow: null };
    store.path.value = { ...path, step: { kind: "question", question: { ...question, piece } } };
    store.usePointed();
    expect(api.answerSheet).not.toHaveBeenCalled();
  });

  it("«No sé» leaves it for somebody else, and says who", async () => {
    const store = await openedPath();
    store.sayUnknown();
    await settled(store);
    expect(questionIn(store.path.value).unknownBy).toBe("Vos");
  });

  it("with no question there is nothing to answer", async () => {
    const store = await openedPath("failed");
    store.choose("x");
    expect(api.answerSheet).not.toHaveBeenCalled();
  });

  it("«Ver otro producto» brings it, and the answer says which it was", async () => {
    showNewSheet("price");
    const store = await openedPath();
    store.seeAnotherProduct();
    await vi.waitFor(() => expect(store.product.value).toBe(1));
    expect(api.getSheetPath).toHaveBeenLastCalledWith("new", 1);
    store.choose("4");
    await settled(store);
    expect(api.answerSheet).toHaveBeenCalledWith(expect.objectContaining({ product: 1 }), key);
    expect(store.product.value).toBe(0);
  });

  it("RF-GE-02: another product that did not come leaves the one there is", async () => {
    const store = await openedPath();
    vi.mocked(api.getSheetPath).mockRejectedValueOnce(httpFailure("offline"));
    store.seeAnotherProduct();
    await vi.waitFor(() => expect(lastToast()?.text).toBe("No se pudo traer otro producto"));
    expect(store.product.value).toBe(0);
  });
});
