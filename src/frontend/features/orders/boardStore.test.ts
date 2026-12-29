// The board of Pedidos (CU-12, RF-CO-01, RF-CO-06, RF-IN-07): «Para pedir» and a column per state, and what each move
// does, with «Deshacer».
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { lastToast } from "@modules/ui-kit/client/ui/Toast/lastToast";
import { toastList } from "@modules/ui-kit/client/ui/Toast/toastList";
import type { Order } from "@shared/orders/types";
import { httpFailure } from "@lib/http/httpFailure";
import * as api from "./api";
import { columnOf, moveSub, moveTip, suggestionId, targetsOf, totalOf, type BoardItem } from "./boardItems";
import { boardMove, markSent } from "./boardMoves";
import { loadedOrders, muteSaves, orderOf, settled } from "./ordersTestStore";

vi.mock("./mocks/api", { spy: true });

beforeAll(muteSaves);
afterEach(() => {
  vi.clearAllMocks();
  toastList.value = [];
});

const anchor = {} as HTMLElement;
const itemOf = (items: BoardItem[], id: string): BoardItem =>
  items.find((item) => item.id === id) as BoardItem;

describe("the board's cards (CU-12)", () => {
  it("RF-IN-07: «Para pedir» first, by supplier; the sent ones last, the late ones on top", async () => {
    const { board } = await loadedOrders();
    expect(board.items.value.map(({ id }) => id)).toEqual([
      "S-ERPA",
      "S-IXNOVA",
      "S-3GE",
      "P-0042",
      "P-0044",
      "P-0039",
      "P-0038",
      "P-0040",
      "P-0041",
      "P-0043",
    ]);
    const suggested = itemOf(board.items.value, "S-ERPA");
    expect([columnOf(suggested), totalOf(suggested)]).toEqual([
      "sug",
      12 * 2400 + 5 * 2880 + 4 * 2700 + 6 * 1200,
    ]);
    expect(totalOf(itemOf(board.items.value, "P-0041"))).toBe(214300);
  });

  it("RF-CO-06: where each card can go, and what the menu says of it", async () => {
    const { board } = await loadedOrders();
    const [suggested, draft, received] = ["S-ERPA", "P-0044", "P-0039"].map((id) =>
      itemOf(board.items.value, id),
    ) as [BoardItem, BoardItem, BoardItem];
    expect([targetsOf(suggested), targetsOf(draft), targetsOf(received)]).toEqual([
      ["draft"],
      ["sent", "cancelled"],
      [],
    ]);
    expect(moveSub(suggested, "draft")).toBe("Se suman al pedido de ERPA");
    expect(moveTip(suggested, "draft")).toBe("Suma estos productos al borrador de ERPA");
    expect(
      ["sug", "sent", "partial", "received", "cancelled"].map((to) => moveSub(draft, to as never)),
    ).toEqual([
      "",
      "Elegís cuándo llega",
      "Con la foto del remito",
      "Con la foto del remito",
      "Se puede deshacer",
    ]);
    expect(moveTip(draft, "sent")).toBe("");
  });
});

describe("moving a card (CU-12)", () => {
  it("RF-CO-01: to «Enviado» it asks when it arrives; then it is sent, with «Deshacer»", async () => {
    const store = await loadedOrders();
    const draft = orderOf(store, "P-0044");
    void boardMove(store)("P-0044", "sent", anchor);
    expect(store.board.sending.value).toMatchObject({ order: draft, anchor });
    markSent(store, draft, "2026-12-15");
    expect(orderOf(store, "P-0044")).toMatchObject({
      status: "sent",
      sentOn: "2026-12-11",
      expectedOn: "2026-12-15",
    });
    expect(lastToast()?.text).toBe("Pedido P-0044 marcado como enviado");
    lastToast()?.onUndo?.();
    await settled();
    expect(api.saveSent).toHaveBeenCalledWith("P-0044", "2026-12-15", expect.any(String));
    expect(api.saveStatus).toHaveBeenCalledWith(
      { orderId: "P-0044", from: "sent", to: "draft" },
      expect.any(String),
    );
  });

  it("RF-CO-02: to «Recibido parcial» or «Recibido» it goes through the photo of the delivery note", async () => {
    const store = await loadedOrders();
    void boardMove(store)("P-0043", "received", anchor);
    expect(store.board.receiving.value?.order.id).toBe("P-0043");
  });

  it("RF-CO-06: to «Cancelado» it goes first among them; «Deshacer» puts it back where it was", async () => {
    const store = await loadedOrders();
    const before = store.orders.value;
    expect(boardMove(store)("P-0043", "cancelled", anchor)).toBe(true);
    expect(store.orders.value[0]).toMatchObject({ id: "P-0043", status: "cancelled" });
    lastToast()?.onUndo?.();
    expect(store.orders.value).toEqual(before);
    await settled();
    expect(vi.mocked(api.saveStatus).mock.calls.map(([sent]) => sent)).toEqual([
      { orderId: "P-0043", from: "sent", to: "cancelled" },
      { orderId: "P-0043", from: "cancelled", to: "sent" },
    ]);
  });

  it("CU-12: to its own column, back to draft, or a card that is not there: nothing", async () => {
    const store = await loadedOrders();
    const move = boardMove(store);
    expect([
      move("P-0044", "draft", anchor),
      move("P-0043", "draft", anchor),
      move("P-9999", "sent", anchor),
    ]).toEqual([false, false, false]);
  });
});

describe("«Para pedir» → «Borrador» (CU-12, RF-IN-07)", () => {
  it("CU-12: the products go into the supplier's draft; «Deshacer» takes them out and back to «Para pedir»", async () => {
    const store = await loadedOrders();
    const draft = orderOf(store, "P-0044");
    expect(boardMove(store)(suggestionId("ERPA"), "draft", anchor)).toEqual({ into: "P-0044" });
    expect(orderOf(store, "P-0044").lines).toHaveLength(draft.lines.length + 4);
    expect(store.suggestions.value.map(({ supplier }) => supplier)).toEqual(["IXNOVA", "3GE"]);
    expect(lastToast()?.text).toBe("Se sumaron 4 sugeridos al borrador P-0044");
    lastToast()?.onUndo?.();
    expect(orderOf(store, "P-0044")).toEqual(draft);
    expect(store.suggestions.value.map(({ supplier }) => supplier)).toEqual(["ERPA", "IXNOVA", "3GE"]);
  });

  it("CU-12: without a draft one is started with them; «Deshacer» takes it away", async () => {
    const store = await loadedOrders();
    const started: Order = { ...orderOf(store, "P-0044"), id: "P-0045", supplier: "IXNOVA", lines: [] };
    vi.mocked(api.saveNewOrder).mockResolvedValueOnce(started);
    expect(await boardMove(store)(suggestionId("IXNOVA"), "draft", anchor)).toEqual({ as: "P-0045" });
    expect(store.orders.value[0]).toMatchObject({ id: "P-0045", lines: { length: 4 } });
    await settled();
    expect(api.saveDraft).toHaveBeenCalledWith(store.orders.value[0]);
    expect(lastToast()?.text).toBe("Se armó el borrador P-0045 de IXNOVA");
    lastToast()?.onUndo?.();
    expect(api.deleteOrder).toHaveBeenCalledWith("P-0045", expect.any(String));
    expect(store.orders.value.map(({ id }) => id)).not.toContain("P-0045");
    expect(store.suggestions.value).toHaveLength(3);
  });

  it("S5 UI-6 RF-GE-02: «Deshacer» of a new draft that could not be taken away says so, and «Reintentar» does it", async () => {
    const store = await loadedOrders();
    const started: Order = { ...orderOf(store, "P-0044"), id: "P-0045", supplier: "IXNOVA", lines: [] };
    vi.mocked(api.saveNewOrder).mockResolvedValueOnce(started);
    vi.mocked(api.deleteOrder).mockRejectedValueOnce(httpFailure("offline"));
    await boardMove(store)(suggestionId("IXNOVA"), "draft", anchor);
    await settled();
    lastToast()?.onUndo?.();
    await settled();
    expect(lastToast()).toMatchObject({ text: "No se pudo guardar el pedido" });
    expect(await lastToast()?.failure?.onRetry()).toBe(true);
    expect(api.deleteOrder).toHaveBeenCalledTimes(2);
  });
});
