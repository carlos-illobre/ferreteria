// RF-AU-05, RF-CF-33: what the activity log says of recovering a copy.
import { expect, it } from "vitest";
import { auditTypes } from "./auditTypes";

it("RF-CF-33: preparing, leaving and recovering a copy, each in plain words", () => {
  const texts = auditTypes
    .filter(({ id }) => /^backup\.(?:recover|before)/.test(id))
    .map(({ id, text }) => [id, text({} as never)]);
  expect(texts).toEqual([
    ["backup.recoverPrepared", "Preparó una copia para recuperarla"],
    ["backup.recoverLeft", "Dejó de recuperar una copia"],
    ["backup.recovered", "Recuperó una copia de seguridad"],
    ["backup.beforeDeleted", "Borró una base de antes de recuperar una copia"],
  ]);
});
