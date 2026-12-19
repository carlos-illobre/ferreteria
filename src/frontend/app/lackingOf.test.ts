// RF-US-22 RF-US-23 RF-US-24 RF-US-28: what the frame shows instead of a screen the person may not open.
import { afterEach, describe, expect, it } from "vitest";
import { myPermissions } from "@domain/Access/myPermissions";
import { lackingOf } from "./lackingOf";

afterEach(() => (myPermissions.value = null));

describe("lackingOf", () => {
  it("RF-US-22: una pantalla que no puede abrir dice que no tiene permiso (quién lo da, aparte: namedLacking)", () => {
    myPermissions.value = new Set(["sell.charge"]);
    expect(lackingOf("reports")).toEqual({ kind: "screen", roles: null, people: [] });
    expect(lackingOf("customers")).toEqual({ kind: "screen", roles: null, people: [] });
  });

  it("RF-US-22: la que puede abrir, y lo que puede cualquiera, se ven", () => {
    myPermissions.value = new Set(["customers.view"]);
    expect(lackingOf("customers")).toBeNull();
    expect(lackingOf("settings")).toBeNull();
  });

  it("RF-US-23: una cuenta sin roles ve, en vez de Vender, que todavía no tiene permisos", () => {
    myPermissions.value = new Set();
    expect(lackingOf("sell")).toEqual({ kind: "noRoles", people: [] });
    expect(lackingOf("reports")).toEqual({ kind: "screen", roles: null, people: [] });
  });

  it("RF-US-24: quien perdió «Vender» pero puede abrir otra pantalla ve que no tiene permiso", () => {
    myPermissions.value = new Set(["reports.view"]);
    expect(lackingOf("sell")).toEqual({ kind: "screen", roles: null, people: [] });
  });

  it("RF-US-24: mientras no llegaron los permisos, la pantalla se ve", () => {
    expect(lackingOf("reports")).toBeNull();
  });

  it("una pantalla fuera del menú no pide permisos", () => {
    myPermissions.value = new Set();
    expect(lackingOf("login")).toBeNull();
  });
});
