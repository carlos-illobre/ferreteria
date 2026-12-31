// CU-02 RF-US-22: what the search of Parámetros says is somewhere else, only for who may open it.
import { afterEach, describe, expect, it } from "vitest";
import { myPermissions } from "@domain/Access/myPermissions";
import { otherPlaces } from "./otherPlaces";

const found = (query: string): (string | null)[] => otherPlaces(query).map(({ path }) => path);

afterEach(() => {
  myPermissions.value = null;
});

describe("otherPlaces", () => {
  it.each([
    ["horario", ["/shop-hours"]],
    ["actividad", ["/audit"]],
    ["permisos", ["/roles"]],
    ["gmail", ["/secrets"]],
    ["gemini", ["/secrets"]],
    ["copias", [null]],
    ["recargo", []],
    ["ho", []],
  ])("CU-02: «%s»", (query, expected) => expect(found(query)).toEqual(expected));

  it("RF-US-22: nothing this person may not open", () => {
    myPermissions.value = new Set(["params.business"]);
    expect(["horario", "actividad", "copias"].map(found)).toEqual([["/shop-hours"], [], []]);
  });
});
