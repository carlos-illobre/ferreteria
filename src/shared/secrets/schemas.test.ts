// RF-CF-16, ADR-0049 §3, RNF-30: what the client sends to load, replace or delete a secret; a value longer than its
// secret's maximum, empty, or with spaces is refused before anything is tested or saved.
import * as v from "valibot";
import { expect, it } from "vitest";
import { deleteSecretSchema, saveSecretSchema } from "./schemas";

it.each([
  [{ secret: "githubIssuesToken", value: "github_pat_inventado1234" }, true],
  [{ secret: "githubIssuesToken", value: "x".repeat(255) }, true],
  [{ secret: "githubIssuesToken", value: "x".repeat(256) }, false],
  [{ secret: "githubIssuesToken", value: "" }, false],
  [{ secret: "githubIssuesToken", value: "con espacio" }, false],
  [{ secret: "githubIssuesToken", value: "salto\nde-linea" }, false],
  [{ secret: "drive-token", value: "token-inventado-1234" }, false],
  [{ secret: "githubIssuesToken" }, false],
])("RNF-30: saving %j is %s", (body, valid) => {
  expect(v.safeParse(saveSecretSchema, body).success).toBe(valid);
});

it.each([
  [{ secret: "githubIssuesToken" }, true],
  [{ secret: "drive-token" }, false],
  [{}, false],
])("ADR-0049 §3: deleting %j is %s", (body, valid) => {
  expect(v.safeParse(deleteSecretSchema, body).success).toBe(valid);
});
