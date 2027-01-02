// «Deshacer» the last answer of a sheet on its way (CU-04, RF-LP-21, ADR-0067 §7): until it is imported, and only for whoever gave it.
import { afterEach, beforeEach, expect, it, vi } from "vitest";
import { HttpError } from "@lib/http/HttpError";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./api";
import { showNewSheet } from "./mocks/sheetPathApi";
import { openedPath, questionIn, settled } from "./pathTestStore";

vi.mock("./mocks/api", { spy: true });

const late = (): HttpError =>
  new HttpError({ kind: "saveFailed", status: 409, code: "sheet_moved_on", message: "It went on." });

beforeEach(() => showNewSheet("importing"));
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  toastList.value = [];
});

it("RF-LP-21: while it waits to be imported, what was asked comes again", async () => {
  const store = await openedPath();
  store.undo();
  expect(store.sending.value).toBe("undo");
  await settled(store);
  expect(api.undoAnswer).toHaveBeenCalledWith({ sheetId: "new", answerId: "vat" }, expect.any(String));
  expect(questionIn(store.path.value).id).toBe("vat");
});

it("RF-LP-21: and the one before, from the next question", async () => {
  showNewSheet("vat");
  const store = await openedPath();
  store.undo();
  await settled(store);
  expect(questionIn(store.path.value).id).toBe("price");
});

it("RF-LP-21: whoever gave no answer has none to take back", async () => {
  const store = await openedPath("unanswered");
  store.undo();
  expect(api.undoAnswer).not.toHaveBeenCalled();
});

it("RF-LP-21: late, it says that it was already imported and shows how it ended", async () => {
  const store = await openedPath();
  vi.mocked(api.undoAnswer).mockRejectedValueOnce(late());
  showNewSheet("imported");
  store.undo();
  await vi.waitFor(() => expect(lastToast()?.text).toBe("Ya se importó: no se puede deshacer"));
  expect(store.path.value.step.kind).toBe("imported");
});

it("RF-LP-21: with another answer since, it says so", async () => {
  const store = await openedPath();
  vi.mocked(api.undoAnswer).mockRejectedValueOnce(late());
  showNewSheet("price");
  store.undo();
  await vi.waitFor(() =>
    expect(lastToast()?.text).toBe("Ya hay otra respuesta después de la tuya: no se puede deshacer"),
  );
});

it("RF-GE-02: what fails stays, with «Reintentar»", async () => {
  const store = await openedPath();
  vi.mocked(api.undoAnswer).mockRejectedValueOnce(httpFailure("offline"));
  store.undo();
  await settled(store);
  expect(store.path.value.step.kind).toBe("importing");
  expect(lastToast()?.failure).toBeDefined();
});
