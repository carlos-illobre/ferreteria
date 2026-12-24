// The state of an order on its screen (CU-12, RF-CO-01, RF-CO-06; ADR-0027 §2): sent once the server has it,
// cancelled at once, each with «Deshacer», which sends the state before.
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { httpFailure } from "@lib/http/httpFailure";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import * as api from "./api";
import { failures, loadedOrder, muteSaves, settled } from "./ordersTestStore";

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
    expect(api.saveSent).toHaveBeenCalledWith("P-0044", "2026-12-14");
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
    expect(api.saveStatus).toHaveBeenCalledWith("P-0044", "sent", "draft");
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

describe("cancelling it (RF-CO-06)", () => {
  it("RF-CO-06: cancelled today; «Deshacer» puts it back as it was", async () => {
    const store = await loadedOrder("P-0043");
    store.cancel();
    expect(store.order.value).toMatchObject({ status: "cancelled", cancelledOn: "2026-12-11" });
    expect(lastToast()?.text).toBe("Se canceló el pedido");
    lastToast()?.onUndo?.();
    expect(store.order.value.status).toBe("sent");
    await settled();
    expect(vi.mocked(api.saveStatus).mock.calls).toEqual([
      ["P-0043", "sent", "cancelled"],
      ["P-0043", "cancelled", "sent"],
    ]);
  });
});
