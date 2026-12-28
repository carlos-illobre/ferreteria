// A piece passes its data-* props to its element (data-view-pane of «Lista | Tablero», CU-03 and CU-17), and only those.
import { describe, expect, it } from "vitest";
import { dataOf } from "./dataOf";

describe("dataOf", () => {
  it("CU-03: only the data-* attributes, with their values", () => {
    expect(
      dataOf({ "data-view-pane": true, "data-keep": "1", title: "Anomalías", onClick: () => undefined }),
    ).toEqual({
      "data-view-pane": "",
      "data-keep": "1",
    });
    expect(dataOf({ title: "Sugerencias" })).toEqual({});
  });

  it("one that is only there has no value", () =>
    expect(dataOf({ "data-more": true, "data-keep": false })).toEqual({
      "data-more": "",
      "data-keep": false,
    }));
});
