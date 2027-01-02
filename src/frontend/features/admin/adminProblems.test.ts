// RF-GE-14 RF-CF-02: what «Guardar cambios» says when something typed is not valid, wherever it is.
import { expect, it } from "vitest";
import { besideButton } from "@modules/ui-kit/client/ui/FormCheck/formProblems";
import type { AdminStore } from "./AdminContext";
import { adminProblems } from "./adminProblems";
import { loadAdmin } from "./loadAdmin";

const said = (store: AdminStore): string | null => besideButton(adminProblems(store));

it("RF-GE-14: with everything valid, changed or not, nothing keeps it from saving", async () => {
  const store = await loadAdmin();
  expect(said(store)).toBeNull();
  store.type("pcts0", "350");
  expect(said(store)).toBeNull();
});

it("RF-GE-14: it says which value and in which section, in the order of the screen", async () => {
  const store = await loadAdmin();
  store.type("late", "-1");
  expect(said(store)).toBe("Revisá «Pedido atrasado después de» (Compras).");
  store.type("pcts0", "abc");
  store.typePublic("contactEmail", "consultas@");
  expect(said(store)).toBe(
    "Revisá «Primero» (Precios), «Pedido atrasado después de» (Compras) y «Correo de Privacidad» (Datos públicos).",
  );
  expect(adminProblems(store).map(({ id, wrong }) => [id, wrong])).toEqual([
    ["param-pcts0", "Tiene que ser un número"],
    ["param-late", "Tiene que ser 0 o más"],
    ["public-contactEmail", "Tiene que ser un correo, como consultas@ejemplo.com"],
  ]);
});

it("RF-GE-14: more than three are counted, and the first one still gets the cursor", async () => {
  const store = await loadAdmin();
  for (const id of ["pcts0", "pcts1", "round", "late"] as const) store.type(id, "abc");
  expect(said(store)).toBe("Revisá los 4 valores marcados.");
  expect(adminProblems(store)[0]?.id).toBe("param-pcts0");
});

it("RF-CF-04: a day that closes before it opens", async () => {
  const store = await loadAdmin();
  for (let tap = 0; tap < 16; tap++) store.stepDayTime(0, "opens", 1);
  expect(said(store)).toBe("Revisá el lunes (Horario del local).");
  expect(adminProblems(store)).toMatchObject([{ id: "day-0", wrong: "Tiene que cerrar después de abrir" }]);
});
