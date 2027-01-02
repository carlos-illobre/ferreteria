// A sheet on its way: what fails, what comes late and what is decided (CU-04, RF-LP-20, RF-LP-21, RF-GE-02, ADR-0067 §7).
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { HttpError } from "@lib/http/HttpError";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./api";
import { showNewSheet } from "./mocks/sheetPathApi";
import { leave, openedPath, questionIn, settled } from "./pathTestStore";
import { redoSheetRecipe } from "./redoSheetRecipe";

vi.mock("./mocks/api", { spy: true });

const coded = (code: string, status = 409): HttpError =>
  new HttpError({ kind: "saveFailed", status, code, message: code });

beforeEach(() => showNewSheet("supplier"));
afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

describe("what fails or comes late", () => {
  it("RF-GE-02: an answer not saved leaves the question, with «Reintentar»", async () => {
    const store = await openedPath();
    vi.mocked(api.answerSheet).mockRejectedValueOnce(httpFailure("saveFailed"));
    store.choose("new");
    await settled(store);
    expect(lastToast()?.text).toBe("No se pudo guardar la respuesta");
    expect(questionIn(store.path.value).id).toBe("supplier");
    expect(await lastToast()?.failure?.onRetry()).toBe(true);
    expect(questionIn(store.path.value).id).toBe("price");
  });

  it("RF-LP-21: somebody else answered first: it says so and shows the question of now", async () => {
    const store = await openedPath();
    vi.mocked(api.answerSheet).mockRejectedValueOnce(coded("sheet_moved_on"));
    showNewSheet("price");
    store.choose("new");
    await settled(store);
    expect(lastToast()?.text).toBe("Otra persona ya contestó esa pregunta");
    await vi.waitFor(() => expect(questionIn(store.path.value).id).toBe("price"));
  });

  it("RF-LP-21: a refusal of another kind is a failure as any", async () => {
    const store = await openedPath();
    vi.mocked(api.answerSheet).mockRejectedValueOnce(coded("other", 400));
    store.choose("new");
    await settled(store);
    expect(lastToast()?.text).toBe("No se pudo guardar la respuesta");
  });
});

describe("the step of now", () => {
  it("RF-LP-21: the same question keeps what is being written", async () => {
    const store = await openedPath();
    store.told.value = "Es de";
    await store.refresh();
    expect(store.told.value).toBe("Es de");
  });

  it("RF-LP-21: seen with another product, a new question comes with its first one", async () => {
    showNewSheet("price");
    const store = await openedPath();
    store.product.value = 2;
    showNewSheet("vat");
    await store.refresh();
    expect(api.getSheetPath).toHaveBeenLastCalledWith("new");
    expect([questionIn(store.path.value).id, store.product.value]).toEqual(["vat", 0]);
  });

  it("RF-LP-21: a sheet that is gone goes back to Planillas; without an answer, it stays", async () => {
    const store = await openedPath();
    vi.mocked(api.getSheetPath).mockRejectedValueOnce(httpFailure("offline"));
    await store.refresh();
    vi.mocked(api.getSheetPath).mockRejectedValueOnce(coded("other", 500));
    await store.refresh();
    expect(leave).not.toHaveBeenCalled();
    vi.mocked(api.getSheetPath).mockRejectedValueOnce(coded("sheet_not_found", 404));
    await store.refresh();
    expect(leave).toHaveBeenCalledOnce();
  });
});

describe("deciding", () => {
  it("CU-04: «Probar otra vez» of one that could not be read, and the reader of before without the key", async () => {
    const failed = await openedPath("failed");
    failed.decide("redo");
    await settled(failed);
    expect(failed.path.value.step.kind).toBe("processing");
    const noKey = await openedPath("noKey");
    noKey.decide("reader");
    await settled(noKey);
    expect(noKey.path.value.step.kind).toBe("imported");
  });

  it("RF-LP-21: «Quitar» takes it away and goes back to Planillas", async () => {
    (await openedPath("failed")).discard();
    await vi.waitFor(() => expect(leave).toHaveBeenCalledOnce());
    expect(lastToast()?.text).toBe("No se importó «Catálogo Sanitarios Paraná.xlsx»");
  });

  it("RF-LP-02: «Rehacer la receta» goes to its path; if it fails, it says so", async () => {
    const go = vi.fn();
    await redoSheetRecipe("erpa", go);
    expect(go).toHaveBeenCalledWith("/lists/path/new");
    vi.mocked(api.redoRecipe).mockRejectedValueOnce(httpFailure("offline"));
    await redoSheetRecipe("erpa", go);
    expect(lastToast()?.text).toBe("No se pudo rehacer la receta");
  });
});
