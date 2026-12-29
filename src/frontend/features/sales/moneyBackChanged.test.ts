// RF-VE-08: what is given back changed between the window and its sending: the server does nothing and the window asks again.
import { describe, expect, it, vi } from "vitest";
import { HttpError } from "@lib/http/HttpError";
import { httpFailure } from "@lib/http/httpFailure";
import { isCancelledRequest } from "@lib/http/isCancelledRequest";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import { toastSettings } from "@modules/ui-kit/client/ui/Toast/toastSettings";
import * as api from "./api";
import type { Picked, ReasonKind } from "./createSales";
import { drawn, opened, saleOf } from "./moneyBackTestStore";
import { loaded, resetEachTest, sent } from "./salesTestStore";

vi.mock("./mocks/api", { spy: true });
resetEachTest();
toastSettings.isCancelled = isCancelledRequest;

const refused = (): HttpError =>
  new HttpError({ kind: "saveFailed", status: 409, code: "refund_changed", message: "x" });

describe("changed before it was sent (RF-VE-08)", () => {
  it.each(["void", "return"] as const)(
    "RF-VE-08: %s: nothing is done, a notice stays and the window opens again as it was, until it is seen",
    async (kind) => {
      const store = await loaded();
      const last = await opened(store, kind);
      last().setReason("Otro");
      await drawn();
      last().setOther("Lo pidió");
      await drawn();
      const save = kind === "void" ? api.saveVoid : api.saveReturn;
      vi.mocked(save).mockRejectedValueOnce(refused());
      last().confirm();
      await drawn();
      await sent();
      const what =
        kind === "void" ? "No se pudo anular la venta de las 18:05" : "No se pudo registrar la devolución";
      expect(toastList.value.map(({ text }) => text)).toEqual([`${what}: cambió lo que hay que devolver`]);
      expect(saleOf(store).voidNote).toBeNull();
      const layer = store.layer.value as { kind: ReasonKind; picked: Picked };
      expect(layer).toMatchObject({ kind, picked: { reason: "Otro", other: "Lo pidió" } });
      const again = await opened(store, kind, layer.picked);
      expect(again()).toMatchObject({ reason: "Otro", other: "Lo pidió", back: last().back });
      expect(again().money.text).toMatch(/^Cambió lo que hay que devolver\. /);
      expect(toastList.value).toEqual([]);
    },
  );

  it("RF-GE-05: on another screen, «Reintentar» works only once the amount is again the one said", async () => {
    const store = await loaded();
    const last = await opened(store, "void");
    vi.mocked(api.saveVoid).mockRejectedValueOnce(refused()).mockRejectedValueOnce(refused());
    vi.mocked(api.getSalesDay).mockRejectedValueOnce(httpFailure("offline"));
    last().confirm();
    await drawn();
    await sent();
    const retry = toastList.value[0]?.failure?.onRetry;
    expect(await retry?.()).toBe(false);
    expect(await retry?.()).toBe(true);
  });
});
