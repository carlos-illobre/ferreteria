// The store of Inventario (CU-11, RF-IN-04, RF-IN-05, RF-AN-03; ADR-0046 «Stores del frontend»): a count shows at
// once, is sent once «Deshacer» is gone and, if it fails, stays in a notice with «Reintentar».
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { HttpErrorKind } from "@lib/http/HttpError";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { waitingSends } from "@modules/ui-kit/client/ui/Toast/waitingSends";
import * as api from "./api";
import { found, loaded, productOf, type } from "./countTestStore";

vi.mock("./mocks/api", { spy: true });

const failures: HttpErrorKind[] = ["saveFailed", "sessionExpired", "offline"];

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  vi.clearAllMocks();
  toastList.value = [];
  waitingSends.clear();
});

describe("saving a count (CU-11)", () => {
  it("RF-IN-04: nothing on screen saves nothing; nothing typed asks for it", async () => {
    const store = await loaded();
    store.productId.value = null;
    store.save();
    expect(toastList.value).toEqual([]);
    store.productId.value = "p2";
    store.save();
    expect(lastToast()).toMatchObject({ text: "Escribí cuántos hay", icon: "info" });
    await vi.advanceTimersByTimeAsync(5000);
    expect(api.saveCount).not.toHaveBeenCalled();
  });

  it("RF-IN-02: a first count shows at once, joins «Contados hoy» and is sent 5 s later", async () => {
    const store = await loaded();
    type(store, ["1", "2"]);
    store.save();
    expect(productOf(store, "p2")).toMatchObject({ stock: 12, isCounted: true });
    expect(store.today.value[0]).toEqual({ productId: "p2", quantity: 12, time: "Ahora" });
    expect([store.productId.value, store.typed.value]).toEqual([null, ""]);
    expect(lastToast()).toMatchObject({ text: "Guardado: 12 un. · escaneá el próximo", isOk: true });
    expect(api.saveCount).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(5000);
    expect(api.saveCount).toHaveBeenCalledExactlyOnceWith(
      { productId: "p2", quantity: 12 },
      expect.stringMatching(/^[0-9a-f-]{36}$/),
    );
  });

  it("RF-IN-05: a different count of a counted product says it goes to Anomalías", async () => {
    const store = await loaded();
    store.open(found(store, "p1"));
    type(store, ["5"]);
    store.save();
    expect(lastToast()).toMatchObject({
      text: "Guardado · quedó registrado en Anomalías",
      icon: "triangle-alert",
    });
  });

  it("RF-AN-03: a difference under the threshold of Administración is saved as any count", async () => {
    const store = await loaded();
    store.data.countDiff = 3;
    store.open(found(store, "p1"));
    type(store, ["6"]);
    store.save();
    expect(lastToast()?.text).toBe("Guardado: 6 un. · escaneá el próximo");
  });

  it("RNF-08: «Deshacer» puts the product back as it was, with what was typed, and sends nothing", async () => {
    const store = await loaded();
    const today = store.today.value;
    type(store, ["4"]);
    store.save();
    lastToast()?.onUndo?.();
    expect(productOf(store, "p2")).toMatchObject({ stock: null, isCounted: false });
    expect([store.today.value, store.productId.value, store.typed.value]).toEqual([today, "p2", "4"]);
    await vi.advanceTimersByTimeAsync(5000);
    expect(api.saveCount).not.toHaveBeenCalled();
  });

  it.each(failures)(
    "RF-GE-05: a count not sent (%s) stays on screen, in a notice with «Reintentar»",
    async (kind) => {
      const store = await loaded();
      vi.mocked(api.saveCount).mockRejectedValueOnce(httpFailure(kind));
      type(store, ["3"]);
      store.save();
      await vi.advanceTimersByTimeAsync(5000);
      expect(toastList.value.map(({ text }) => text)).toEqual([
        "No se pudo guardar el conteo de Cinta aisladora 3M Temflex 1550 azul 20 m",
      ]);
      expect(productOf(store, "p2")).toMatchObject({ stock: 3 });
      const sent = vi.mocked(api.saveCount).mock.calls;
      await lastToast()?.failure?.onRetry();
      expect(sent).toEqual([sent[0], sent[0]]);
    },
  );
});
