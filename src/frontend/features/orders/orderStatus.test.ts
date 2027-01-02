// The state of an order on its screen (CU-12, RF-CO-01, RF-CO-06; ADR-0027 §2): sent once the server has it,
// cancelled at once, each with «Deshacer», which sends the state before.
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./api";
import { failures, loadedOrder, muteSaves, settled, statusSent } from "./ordersTestStore";

vi.mock("./mocks/api", { spy: true });

beforeAll(muteSaves);
afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

describe("marking it as sent (RF-CO-01)", () => {
  it("RF-CO-01: busy while the server records it; then sent today with its total; «Deshacer» makes it a draft", async () => {
    const store = await loadedOrder();
    const draft = store.order.value;
    store.markSent();
    expect(store.isSending.value).toBe(true);
    await settled();
    expect(api.saveSent).toHaveBeenCalledWith("P-0044", "2026-12-14", expect.any(String));
    expect(store.isSending.value).toBe(false);
    expect(store.order.value).toMatchObject({
      status: "sent",
      sentOn: "2026-12-11",
      sentTotal: { lines: 5 },
    });
    expect(lastToast()).toMatchObject({ text: "Pedido marcado como enviado", isOk: true });
    lastToast()?.onUndo?.();
    await settled();
    expect(store.order.value).toEqual(draft);
    expect(api.saveStatus).toHaveBeenCalledWith(
      { orderId: "P-0044", from: "sent", to: "draft" },
      expect.any(String),
    );
  });

  it("RF-CO-05: the discount changed right before arrives first", async () => {
    const store = await loadedOrder();
    store.setDiscounts([2700]);
    store.markSent();
    await settled();
    expect(vi.mocked(api.saveDraft).mock.lastCall?.[0].discount).toBe(27);
    const [[drafted], [sent]] = [api.saveDraft, api.saveSent].map(
      (save) => vi.mocked(save).mock.invocationCallOrder,
    ) as [[number], [number]];
    expect(drafted).toBeLessThan(sent);
  });

  it.each(failures)(
    "RF-CO-05 RF-GE-02: a discount that could not be saved (%s): it is not sent; «Reintentar» saves it and sends it",
    async (kind) => {
      const store = await loadedOrder();
      vi.mocked(api.saveDraft)
        .mockRejectedValueOnce(httpFailure(kind))
        .mockRejectedValueOnce(httpFailure(kind));
      store.setDiscounts([2700]);
      store.markSent();
      await settled();
      expect(api.saveSent).not.toHaveBeenCalled();
      expect(store.order.value).toMatchObject({ status: "draft", discount: 27 });
      expect(lastToast()?.text).toBe("No se pudo marcar como enviado");
      expect(await lastToast()?.failure?.onRetry()).toBe(true);
      expect(vi.mocked(api.saveDraft).mock.lastCall?.[0].discount).toBe(27);
      expect(api.saveSent).toHaveBeenCalledTimes(1);
      expect(store.order.value.status).toBe("sent");
    },
  );

  it("RF-GE-02: once it was sent with its discount, the first notice's «Reintentar» saves nothing again", async () => {
    const store = await loadedOrder();
    vi.mocked(api.saveDraft).mockRejectedValueOnce(httpFailure("offline"));
    store.setDiscounts([2700]);
    await settled();
    const first = lastToast();
    store.markSent();
    await settled();
    expect(store.order.value.status).toBe("sent");
    vi.mocked(api.saveDraft).mockClear();
    expect(await first?.failure?.onRetry()).toBe(true);
    expect(api.saveDraft).not.toHaveBeenCalled();
  });

  it("RF-CO-05: with a discount that is not understood it is not sent", async () => {
    const store = await loadedOrder();
    store.unread.value = new Set(["order"]);
    store.markSent();
    await settled();
    expect(api.saveSent).not.toHaveBeenCalled();
  });

  it("RF-TE-23: asked again while it is being sent, it is sent once", async () => {
    const store = await loadedOrder();
    store.markSent();
    store.markSent();
    await settled();
    expect(api.saveSent).toHaveBeenCalledTimes(1);
  });

  it.each(failures)(
    "RF-GE-02: if it could not be sent (%s) it stays a draft; «Reintentar» sends it",
    async (kind) => {
      const store = await loadedOrder();
      vi.mocked(api.saveSent).mockRejectedValueOnce(httpFailure(kind));
      store.markSent();
      await settled();
      expect(store.order.value.status).toBe("draft");
      expect(lastToast()).toMatchObject({ text: "No se pudo marcar como enviado" });
      expect(await lastToast()?.failure?.onRetry()).toBe(true);
      expect(store.order.value.status).toBe("sent");
    },
  );
});

describe("correcting the discounts of one already sent (RF-CO-05)", () => {
  it("RF-CO-05: on purpose, saved at once with its total again; «Deshacer» puts the ones of before", async () => {
    const store = await loadedOrder("P-0043");
    const before = store.order.value;
    expect([store.canCorrect.value, store.canDiscount.value]).toEqual([true, false]);
    store.isCorrecting.value = true;
    expect(store.canDiscount.value).toBe(true);
    store.setDiscounts([1000, 500]);
    await settled();
    const sentTotal = { net: store.totals.value.net };
    expect(store.order.value).toMatchObject({ discount: 14.5, status: "sent", sentTotal });
    expect(api.saveDiscounts).toHaveBeenLastCalledWith(store.order.value);
    expect(api.saveDraft).not.toHaveBeenCalled();
    expect(lastToast()).toMatchObject({ text: "Se corrigió el descuento", isOk: true });
    lastToast()?.onUndo?.();
    await settled();
    expect(store.order.value).toEqual(before);
    expect(api.saveDiscounts).toHaveBeenLastCalledWith(before);
  });

  it("RF-CO-05: a draft's need no correcting, and a cancelled one's are not corrected", async () => {
    const [draft, cancelled] = [await loadedOrder(), await loadedOrder("P-0040")];
    cancelled.isCorrecting.value = true;
    expect([draft.canCorrect.value, draft.canDiscount.value]).toEqual([false, true]);
    expect([cancelled.canCorrect.value, cancelled.canDiscount.value]).toEqual([false, false]);
  });
});

describe("cancelling it (RF-CO-06)", () => {
  it("RF-CO-06: cancelled today; «Deshacer» puts it back as it was", async () => {
    const store = await loadedOrder("P-0043");
    store.cancel();
    expect(store.order.value).toMatchObject({ status: "cancelled", cancelledOn: "2026-12-11" });
    expect(lastToast()?.text).toBe("Se canceló el pedido");
    lastToast()?.onUndo?.();
    expect(store.order.value.status).toBe("sent");
    await settled();
    expect(statusSent()).toEqual([
      ["P-0043", "sent", "cancelled"],
      ["P-0043", "cancelled", "sent"],
    ]);
  });
});
