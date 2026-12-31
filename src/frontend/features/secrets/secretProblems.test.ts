// RF-GE-14 RF-CF-16 RF-CR-08: a window of keys says what keeps it from trying them.
import { expect, it } from "vitest";
import { besideButton, underBox } from "@modules/ui-kit/client/ui/FormCheck/formProblems";
import { aiModelProblems, clientProblems, keyProblems, repoProblems } from "./secretProblems";
import { testAndSave } from "./testAndSave";

const model = "gemini-3.5-flash-lite";
const chosen = { model, plan: "free", figures: null } as const;
const id = "123-abc.apps.googleusercontent.com";

it.each([
  ["a key", keyProblems(" "), "Falta la clave."],
  ["a key written", keyProblems("clave-inventada"), null],
  ["the project", repoProblems("", null), "Falta el proyecto."],
  ["the project, not one", repoProblems("ferreteria", null), "Revisá el proyecto."],
  [
    "the project there was",
    repoProblems(" ferreteria/pedidos ", "ferreteria/pedidos"),
    "Es el mismo que ya está.",
  ],
  ["another project", repoProblems("ferreteria/pedidos", null), null],
  ["the AI model", aiModelProblems({ model, plan: "" }, null), "Falta elegir si la cuenta es gratis o paga."],
  ["the AI model there was", aiModelProblems({ model, plan: "free" }, chosen), "Es lo mismo que ya está."],
  ["the AI model with another account", aiModelProblems({ model, plan: "paid" }, chosen), null],
  ["the first AI model", aiModelProblems({ model, plan: "free" }, null), null],
  ["the Gmail's keys", clientProblems({ id: "", secret: "" }), "Faltan el ID de cliente y el secreto."],
  [
    "the Gmail's keys, with a wrong one",
    clientProblems({ id: "123", secret: "s" }),
    "Revisá el ID de cliente.",
  ],
  ["the Gmail's keys written", clientProblems({ id, secret: "s" }), null],
])("RF-GE-14: %s", (_, problems, said) => {
  expect(besideButton(problems)).toBe(said);
});

it("RF-GE-14: under its box, how it is written", () => {
  const [repo] = repoProblems("ferreteria", null);
  expect(repo && underBox(repo)).toBe("Tiene que ser dueño/nombre, como ferreteria/pedidos");
});

it("ADR-0049 §3.5: the button says it is trying it", () => {
  expect([false, true].map((isSaving) => testAndSave(isSaving).saveText)).toEqual([
    "Probar y guardar",
    "Probando…",
  ]);
});
