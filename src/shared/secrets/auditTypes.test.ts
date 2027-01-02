// RF-CF-16 RF-AU-05: the phrases of Claves de servicios in Actividad: which of the two AIs the model was chosen for.
import { expect, it } from "vitest";
import { auditTypes } from "./auditTypes";

it("RF-AU-05 ADR-0067 §8: the model of the photos and the one of the lists say which is which", () => {
  const phrase = (id: string): string | undefined =>
    auditTypes.find((type) => type.id === id)?.text({} as never);
  expect(phrase("secrets.modelSaved")).toBe("Eligió el modelo de IA que lee las fotos");
  expect(phrase("secrets.recipeModelSaved")).toBe(
    "Eligió el modelo de IA para las listas de proveedores nuevas",
  );
});
