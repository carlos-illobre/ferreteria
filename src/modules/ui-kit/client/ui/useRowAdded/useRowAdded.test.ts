// docs/ux/lineamientos.md «Movimiento»: a table's or list's first rows come up one after the other; a row added later
// (CU-09 a product added to the sale) springs in on its own, without waiting.
import { h, render, type ComponentChild } from "preact";
import { act } from "preact/test-utils";
import { describe, expect, it } from "vitest";
import { RowsSettled } from "./RowsSettled";
import entry from "./rowEntry.module.css";
import { useRowAdded } from "./useRowAdded";
import { useSettledRef } from "./useSettledRef";

describe("useRowAdded", () => {
  it("CU-09: the first rows enter in turn; one added after they settled springs in alone, and keeps its look", () => {
    const parent = {} as Element;
    const looks = new Map<string, string>();
    const Row = ({ id }: { id: string }): null => {
      looks.set(id, useRowAdded());
      return null;
    };
    const Rows = ({ ids }: { ids: string[] }): ComponentChild =>
      h(RowsSettled.Provider, { value: useSettledRef() }, ...ids.map((id) => h(Row, { id, key: id })));
    act(() => render(h(Rows, { ids: ["a", "b"] }), parent));
    act(() => render(h(Rows, { ids: ["a", "b", "c"] }), parent));
    expect(Object.fromEntries(looks)).toEqual({ a: entry.row, b: entry.row, c: entry.added });
    act(() => render(null, parent));
  });

  it("CU-09: a row outside any table enters as a first row", () => {
    const parent = {} as Element;
    let look = "";
    const Row = (): null => {
      look = useRowAdded();
      return null;
    };
    act(() => render(h(Row, null), parent));
    expect(look).toBe(entry.row);
    act(() => render(null, parent));
  });
});
