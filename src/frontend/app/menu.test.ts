// RF-US-15 RF-US-22 (permisos.md): every screen of the menu says what opens it with permissions of the catalogue, and
// every screen of permisos.md opens from the menu: a feature that declares its permissions and no menu entry for them
// fails here. CU-03 RF-AN-01, CU-12 RF-CO-06: the badges follow their counts, none at zero.
import { describe, expect, it, vi } from "vitest";
import { openAnomalyCount } from "@domain/Anomaly/openAnomalyCount";
import { unansweredSheets } from "@domain/Lists/unansweredSheets";
import { keyTable } from "@domain/Shortcuts/keyTable";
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
    expect(keys.join("")).toMatch(/^[A-Z]{12}$/);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it("«Qué va en el menú»: «Más» tiene ocho opciones, por cuánto se usan", () => {
    expect(menu.filter(({ isMore }) => isMore).map(({ name }) => name)).toEqual([
      "Clientes",
      "Costos",
      "RRHH",
      "Reportes",
      "Procesos",
      "Sugerencias",
      "Administración",
      "Configuración",
    ]);
  });

  it("RF-US-22: Administración junta lo del sistema en pestañas, cada una con sus permisos", () => {
    const section = menu.find(({ id }) => id === "administration");
    const tabs = section?.tabs?.map(({ name, permissions }) => [name, permissions?.[0]]);
    expect(tabs).toEqual([
      ["Anomalías", "anomalies.view"],
      ["Parámetros", "params.business"],
      ["Usuarios", "users.manage"],
      ["Roles", "roles.manage"],
      ["Actividad", "audit.manage"],
      ["Copias de seguridad", "backups.view"],
      ["Claves de servicios", "secrets.manage"],
    ]);
    expect(section?.isMore).toBe(true);
  });

  it("RF-TE-20: cada pestaña tiene su tecla (Alt + 1, 2…)", () => {
    const known = keyTable.flatMap(({ actions }) => actions).map(({ id }) => id);
    const most = Math.max(...menu.map(({ tabs = [] }) => tabs.length));
    expect(known).toContain(`app.tab${most}`);
  });

  it("RF-AN-01 RF-CO-06: el número de Anomalías, también en Administración, y el de Pedidos siguen su cuenta y no se muestran en cero", () => {
    const tabs = menu.flatMap(({ tabs: own }) => own ?? []);
    const section = menu.find(({ id }) => id === "administration");
    const counted = [section, ...["anomalies", "orders"].map((one) => tabs.find(({ id }) => id === one))];
    const shown = (): unknown[] => counted.map((entry) => entry?.count);
    expect(shown()).toEqual([undefined, undefined, undefined]);
    openAnomalyCount.value = 3;
    counts.awaitingOrders = 2;
    expect(shown()).toEqual([3, 3, 2]);
    openAnomalyCount.value = 0;
  });

  it("RF-LP-21: el número de planillas por contestar, en Listas de precios y en Planillas, y nada en cero", () => {
    const section = menu.find(({ id }) => id === "prices");
    const shown = (): unknown[] =>
      [section, section?.tabs?.find(({ id }) => id === "lists")].map((one) => one?.count);
    expect(shown()).toEqual([undefined, undefined]);
    unansweredSheets.value = 2;
    expect(shown()).toEqual([2, 2]);
    unansweredSheets.value = 0;
  });
});
