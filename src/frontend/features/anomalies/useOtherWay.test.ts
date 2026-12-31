// RF-AN-02 RF-CO-08 RF-LP-02: the button of an anomaly that is not the suggested way.
import { h, render } from "preact";
import { act } from "preact/test-utils";
import { beforeEach, expect, it, vi } from "vitest";
import type { Anomaly } from "@shared/anomalies/types";
import { AnomaliesContext, type AnomaliesStore } from "./AnomaliesContext";
import { useOtherWay, type OtherWay } from "./useOtherWay";

const navigate = vi.fn();
vi.mock("@lib/router/useNavigate", () => ({ useNavigate: () => navigate }));

const [resolve, link, onDone] = [vi.fn(), vi.fn(), vi.fn()];
beforeEach(() => vi.clearAllMocks());

// What the hook says now, on an anomaly whose other button says that.
const wayOf = (alt: string, more: Partial<Anomaly> = {}): { now: () => OtherWay; anomaly: Anomaly } => {
  const anomaly = { id: "a1", fix: "Pedir el lector nuevo", origin: "/sales", alt, ...more } as Anomaly;
  let way: OtherWay | undefined;
  const Screen = (): null => {
    way = useOtherWay(anomaly, " un comentario ", onDone);
    return null;
  };
  const value = { resolve, link } as unknown as AnomaliesStore;
  act(() => render(h(AnomaliesContext.Provider, { value, children: h(Screen, {}) }), {} as Element));
  return { now: () => way as OtherWay, anomaly };
};

it("RF-LP-02: «Descartar la planilla» asks first; going back changes nothing, and yes resolves it once", () => {
  const { now, anomaly } = wayOf("Descartar la planilla");
  act(() => now().onOther());
  expect(now().asking).toBe("discard");
  act(() => now().onClose());
  expect(now().asking).toBeNull();
  expect([resolve, onDone].map((each) => each.mock.calls.length)).toEqual([0, 0]);
  act(() => now().onOther());
  act(() => now().onDiscard());
  expect(now().asking).toBeNull();
  expect(onDone).toHaveBeenCalledOnce();
  expect(resolve.mock.calls).toEqual([[anomaly, "other", "un comentario"]]);
});

it("RF-CO-08: «Elegir otro» opens the product finder, and what is chosen is linked", () => {
  const { now, anomaly } = wayOf("Elegir otro");
  act(() => now().onOther());
  expect(now().asking).toBe("product");
  act(() => now().onPick({ id: "p3", name: "Llave ajustable" }));
  expect(now().asking).toBeNull();
  expect(link.mock.calls).toEqual([[anomaly, { id: "p3", name: "Llave ajustable" }, "un comentario"]]);
  expect(resolve).not.toHaveBeenCalled();
});

it("RF-AN-02: any other resolves in one tap, or goes to the operation when it is only marked reviewed", () => {
  const dropped = wayOf("Dejar el del pedido");
  act(() => dropped.now().onOther());
  expect(resolve.mock.calls).toEqual([[dropped.anomaly, "other", "un comentario"]]);
  const sale = wayOf("Ver la venta", { fix: "Marcar revisada" });
  act(() => sale.now().onOther());
  expect(navigate.mock.calls).toEqual([["/sales"]]);
  expect(resolve).toHaveBeenCalledOnce();
});
