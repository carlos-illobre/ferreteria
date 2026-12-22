// The title a screen gives itself over the frame's (CU-06 a product's name, CU-12 «Pedido a <proveedor>»), while it
// is shown; leaving it, the frame's own comes back.
import { h, render } from "preact";
import { act } from "preact/test-utils";
import { describe, expect, it } from "vitest";
import { screenTitle } from "./screenTitle";
import { useScreenTitle } from "./useScreenTitle";

describe("useScreenTitle", () => {
  it("CU-06: the screen's title while it is shown, updated when it changes, none once it leaves", () => {
    const parent = {} as Element;
    const Screen = ({ title }: { title: string }): null => {
      useScreenTitle(title);
      return null;
    };
    expect(screenTitle.value).toBeNull();
    act(() => render(h(Screen, { title: "Martillo galponero 500 g" }), parent));
    expect(screenTitle.value).toBe("Martillo galponero 500 g");
    act(() => render(h(Screen, { title: "Pedido a Proveedor de prueba" }), parent));
    expect(screenTitle.value).toBe("Pedido a Proveedor de prueba");
    act(() => render(null, parent));
    expect(screenTitle.value).toBeNull();
  });
});
