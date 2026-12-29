// RF-US-15 RF-US-22 (permisos.md): every screen of the menu says what opens it with permissions of the catalogue, and
// every screen of permisos.md opens from the menu: a feature that declares its permissions and no menu entry for them
// fails here. CU-03 RF-AN-01, CU-12 RF-CO-06: the badges follow their counts, none at zero.
import { describe, expect, it, vi } from "vitest";
import { openAnomalyCount } from "@domain/Anomaly/openAnomalyCount";
import { comingGroups } from "@shared/roles/comingGroups";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { menu } from "./menu";
import { menuScreens } from "./menuScreens";

const counts = vi.hoisted(() => ({ awaitingOrders: 0 }));
vi.mock("./menuCounts", () => ({ menuCounts: counts }));

const opening = new Set(menu.flatMap(menuScreens).flatMap(({ permissions }) => permissions));

describe("menu", () => {
  it("RF-US-15: cada pantalla del menú se abre con permisos del catálogo", () => {
    const known = new Set(permissionCatalog.permissions.map(({ id }) => id));
    expect([...opening].filter((id) => !known.has(id))).toEqual([]);
  });

  it("RF-US-22: cada pantalla de permisos.md tiene en el menú una entrada que abre con uno de sus permisos", () => {
    const unopened = permissionCatalog.groups.filter(({ ids }) => !ids.some((id) => opening.has(id)));
    expect(unopened.map(({ name }) => name)).toEqual([]);
  });

  it("RF-RS-45: Roles no ofrece todavía los permisos de las secciones que el menú no muestra, y de ninguna otra", () => {
    const unlisted = menu.filter(({ isUnlisted }) => isUnlisted).map(({ name }) => name);
    expect(unlisted).toEqual([...comingGroups]);
  });

  it("RF-TE-18: cada sección se abre con una letra sola, distinta de las demás", () => {
    const keys = menu.map(({ key }) => key);
    expect(keys.join("")).toMatch(/^[A-Z]{16}$/);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("CU-22 RF-PN-01: Procesos va en «Más», después de Roles, y se abre con «Ver procesos»", () => {
    const ids = menu.map(({ id }) => id);
    const processes = menu.find(({ id }) => id === "processes");
    expect(ids.indexOf("processes")).toBeGreaterThan(ids.indexOf("roles"));
    expect([processes?.isMore, processes?.permissions]).toEqual([true, ["processes.view"]]);
  });

  it("RF-AN-01 RF-CO-06: el número de Anomalías y de Pedidos sigue su cuenta y no se muestra en cero", () => {
    const anomalies = menu.find(({ id }) => id === "anomalies");
    const orders = menu.flatMap(({ tabs }) => tabs ?? []).find(({ id }) => id === "orders");
    expect([anomalies?.count, orders?.count]).toEqual([undefined, undefined]);
    openAnomalyCount.value = 3;
    counts.awaitingOrders = 2;
    expect([anomalies?.count, orders?.count]).toEqual([3, 2]);
    openAnomalyCount.value = 0;
  });
});
