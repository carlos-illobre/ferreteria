// A change already on screen, saved (RF-GE-02, RF-GE-05): if it fails, the notice stays with «Reintentar» and what is
// on screen is not lost; if the person chose not to confirm who acts (RF-US-29), the screen goes back and nothing shows.
import { afterEach, describe, expect, it, vi } from "vitest";
import { lastToast } from "./lastToast";
import { saveOrRetry } from "./saveOrRetry";
import { toastList } from "./toastList";
import { toastSettings } from "./toastSettings";

// An invented failure the host calls «not confirmed» (ADR-0055 §2): the kit knows no HTTP client.
class Cancelled extends Error {}
toastSettings.isCancelled = (error) => error instanceof Cancelled;

const texts = { text: "No se pudo guardar el precio", retriedText: "Se guardó el precio" };

afterEach(() => {
  toastList.value = [];
});

describe("saveOrRetry", () => {
  it("RF-GE-02: saved, nothing shows and nothing goes back", async () => {
    const revert = vi.fn();
    await saveOrRetry(async () => ({}), { ...texts, revert });
    expect(toastList.value).toEqual([]);
    expect(revert).not.toHaveBeenCalled();
  });

  it("RF-GE-02: failed, the notice stays with its texts and «Reintentar», and the screen keeps the change", async () => {
    const revert = vi.fn();
    await saveOrRetry(() => Promise.reject(new Error("offline")), { ...texts, isClosable: true, revert });
    expect(lastToast()).toMatchObject({
      text: "No se pudo guardar el precio",
      failure: { retriedText: "Se guardó el precio", isClosable: true },
    });
    expect(revert).not.toHaveBeenCalled();
  });

  it("RF-GE-02: the notice says why, when it is known", async () => {
    const why = (error: unknown): string | null =>
      (error as Error).message === "heavy" ? "pesa mucho" : null;
    await saveOrRetry(() => Promise.reject(new Error("heavy")), { ...texts, why });
    expect(lastToast()?.text).toBe("No se pudo guardar el precio: pesa mucho");
    await saveOrRetry(() => Promise.reject(new Error("other")), { ...texts, why });
    expect(lastToast()?.text).toBe("No se pudo guardar el precio");
  });

  it("RF-GE-02: a failure that trying again cannot solve is settled by whoever saves, without «Reintentar»", async () => {
    const settle = vi.fn((error: unknown) => (error as Error).message === "gone");
    await saveOrRetry(() => Promise.reject(new Error("gone")), { ...texts, settle });
    expect(toastList.value).toEqual([]);
    await saveOrRetry(() => Promise.reject(new Error("other")), { ...texts, settle });
    expect(lastToast()?.failure).toBeDefined();
  });

  it("RF-GE-05: «Reintentar» saves it again and says whether it was saved", async () => {
    const save = vi
      .fn<() => Promise<unknown>>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockRejectedValueOnce(new Error("offline"))
      .mockResolvedValueOnce({});
    await saveOrRetry(save, texts);
    const retry = lastToast()?.failure?.onRetry;
    expect(await retry?.()).toBe(false);
    expect(await retry?.()).toBe(true);
    expect(save).toHaveBeenCalledTimes(3);
  });

  it("RF-US-29: not confirming who acts puts the screen back, with no notice", async () => {
    const revert = vi.fn();
    await saveOrRetry(() => Promise.reject(new Cancelled()), { ...texts, revert });
    expect(revert).toHaveBeenCalledOnce();
    expect(toastList.value).toEqual([]);
  });

  it("RF-US-29: not confirming, with nothing to put back, also shows nothing", async () => {
    await saveOrRetry(() => Promise.reject(new Cancelled()), texts);
    expect(toastList.value).toEqual([]);
  });

  it("RF-US-29: «Reintentar» not confirmed is not saved, and the notice stays", async () => {
    const save = vi
      .fn<() => Promise<unknown>>()
      .mockRejectedValueOnce(new Error("offline"))
      .mockRejectedValueOnce(new Cancelled());
    await saveOrRetry(save, texts);
    expect(await lastToast()?.failure?.onRetry()).toBe(false);
    expect(toastList.value.map(({ text }) => text)).toEqual(["No se pudo guardar el precio"]);
  });
});
