// The store of Sugerencias (CU-17; ADR-0046 «Stores del frontend»): the comments under a report, and what is new, each
// shown once it is saved; what fails stays written, with «Reintentar», and is never done twice.
import { afterEach, describe, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { toastSettings } from "@modules/ui-kit/client/ui/Toast/toastSettings";
import type { ReportComment } from "@shared/feedback/types";
import * as api from "./api";
import type { FeedbackStore } from "./FeedbackContext";
import { firstReport, loadedFeedback, notices, refusal } from "./feedbackStoreFixtures";

vi.mock("./mocks/api", { spy: true });

// «Reintentar», on the last notice.
const retry = async (): Promise<boolean | undefined> => lastToast()?.failure?.onRetry();
const reachOf = toastSettings.reachOf;

afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
  toastSettings.reachOf = reachOf;
});

const written = async (text: string): Promise<FeedbackStore> => {
  const store = await loadedFeedback();
  store.write("r1", text);
  return store;
};

const send = (store: FeedbackStore): Promise<boolean> =>
  store.comment(firstReport(store), store.drafts.value["r1"] as string);

describe("the comments (RF-EM-05)", () => {
  it("RF-EM-05: one is shown once it is saved, and its box is empty again", async () => {
    const store = await written("  Con Mercado Pago  ");
    expect(store.hasDraft()).toBe(true);
    expect(await send(store)).toBe(true);
    expect(firstReport(store).comments).toMatchObject([{ text: "Con Mercado Pago", isMine: true }]);
    expect(store.hasDraft()).toBe(false);
  });

  it("RF-EM-05: what is written under each report is kept apart; spaces alone are nothing written", async () => {
    const store = await written("Uno");
    store.write("r2", "  ");
    expect(store.drafts.value).toEqual({ r1: "Uno", r2: "  " });
    await send(store);
    expect(store.hasDraft()).toBe(false);
  });

  it("RF-EM-05: what is written while it goes stays", async () => {
    const store = await written("Uno");
    const going = send(store);
    store.write("r1", "Uno y dos");
    await going;
    expect(store.drafts.value["r1"]).toBe("Uno y dos");
  });

  it("RF-GE-02, ADR-0028 §6: one that fails stays written; its button again is the same action, and the old notice goes", async () => {
    toastSettings.reachOf = () => "unknown";
    vi.mocked(api.addComment)
      .mockRejectedValueOnce(httpFailure("offline"))
      .mockRejectedValueOnce(httpFailure("offline"));
    const store = await written("Uno");
    expect(await send(store)).toBe(false);
    expect(lastToast()?.failure?.isUnsure?.()).toBe(true);
    expect(store.drafts.value["r1"]).toBe("Uno");
    expect(await send(store)).toBe(false);
    expect(notices()).toEqual(["No se pudo guardar el comentario"]);
    expect(await retry()).toBe(true);
    const keys = vi.mocked(api.addComment).mock.calls.map(([, , key]) => key);
    expect([keys.length, new Set(keys).size]).toEqual([3, 1]);
    expect(store.hasDraft()).toBe(false);
  });

  it("ADR-0028 §6: with other words it is another action", async () => {
    toastSettings.reachOf = () => "unknown";
    vi.mocked(api.addComment).mockRejectedValueOnce(httpFailure("offline"));
    const store = await written("Uno");
    await send(store);
    store.write("r1", "Dos");
    await send(store);
    const keys = vi.mocked(api.addComment).mock.calls.map(([, , key]) => key);
    expect(new Set(keys).size).toBe(2);
  });

  it("RF-EM-05: a report with no room left says so, without «Reintentar»", async () => {
    vi.mocked(api.addComment).mockRejectedValueOnce(refusal("too_many_comments"));
    const store = await written("Uno");
    expect(await send(store)).toBe(false);
    expect(lastToast()).toMatchObject({ text: "Este reporte ya tiene todos los comentarios que entran" });
    expect(lastToast()?.failure).toBeUndefined();
  });

  const commented = async (): Promise<[FeedbackStore, ReportComment]> => {
    const store = await written("Uno");
    await send(store);
    return [store, firstReport(store).comments[0] as ReportComment];
  };

  it("RF-EM-05: the window of another comment stays when this one is saved", async () => {
    const [store, comment] = await commented();
    store.correcting.value = { ...comment, id: "another" };
    await store.correct(comment, "Tres");
    expect(store.correcting.value).toMatchObject({ id: "another" });
  });

  it("RF-EM-05: theirs is corrected in its window, which closes once it is saved, and deleted", async () => {
    const [store, comment] = await commented();
    store.correcting.value = comment;
    vi.mocked(api.editComment).mockRejectedValueOnce(httpFailure("saveFailed"));
    expect(await store.correct(comment, "Dos")).toBe(false);
    expect(store.correcting.value).toBe(comment);
    vi.mocked(api.editComment).mockRejectedValueOnce(httpFailure("saveFailed"));
    expect(await retry()).toBe(false);
    expect(await store.correct(comment, "Dos")).toBe(true);
    expect(store.correcting.value).toBeNull();
    expect(firstReport(store).comments).toMatchObject([{ text: "Dos", isEdited: true }]);
    expect(await store.remove(comment)).toBe(true);
    expect(firstReport(store).comments).toEqual([]);
  });
});

describe("what is new (RF-EM-08)", () => {
  it("RF-EM-08: a report seen comes as it is now; without an answer, it stays new", async () => {
    const store = await loadedFeedback();
    const report = { ...firstReport(store), hasNews: true };
    store.items.value = [report, ...store.items.value.slice(1)];
    vi.mocked(api.seeReport).mockRejectedValueOnce(httpFailure("offline"));
    await store.see(report);
    expect([firstReport(store).hasNews, notices()]).toEqual([true, []]);
    await store.see(report);
    expect(firstReport(store).hasNews).toBe(false);
  });
});
