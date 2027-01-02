// ADR-0049 §3.4: a secret loaded, replaced or deleted leaves a notice for everyone who holds secrets.manage, at the top
// of the secrets screen, saying which secret and who, never its value nor an email.
import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { secretNoticeKinds } from "./secretNoticeKinds";

const kinds = Object.values(secretNoticeKinds);
const { issuesRepoChanged, aiModelChanged, recipeModelChanged, ...ofSecrets } = secretNoticeKinds;
const params = { who: "Usuario de prueba", secret: "githubIssuesToken" } as const;

describe("secretNoticeKinds", () => {
  it("ADR-0049 §3.4: every kind asks for secrets.manage, exclusive, and shows at the place «secrets»", () => {
    expect(new Set(kinds.map(({ permission }) => permission))).toEqual(new Set(["secrets.manage"]));
    expect(permissionCatalog.exclusive.has("secrets.manage")).toBe(true);
    expect(new Set(kinds.map(({ place }) => place))).toEqual(new Set(["secrets"]));
  });

  it.each([
    [
      secretNoticeKinds.secretLoaded.text(params),
      "Usuario de prueba cargó la clave de GitHub de los pedidos de lectores.",
    ],
    [
      secretNoticeKinds.secretReplaced.text(params),
      "Usuario de prueba reemplazó la clave de GitHub de los pedidos de lectores.",
    ],
    [
      secretNoticeKinds.secretDeleted.text(params),
      "Usuario de prueba borró la clave de GitHub de los pedidos de lectores.",
    ],
  ])("ADR-0049 §3.4: «%s»", (text, expected) => {
    expect(text).toBe(expected);
  });

  it.each(Object.values(ofSecrets))(
    "ADR-0049 §3.1: a notice has no field for a value, and who did it is never an email",
    (kind) => {
      expect(v.safeParse(kind.params, params).success).toBe(true);
      expect(v.safeParse(kind.params, { ...params, who: "usuario1@ejemplo.com" }).success).toBe(false);
      expect(v.safeParse(kind.params, { ...params, secret: "token-inventado-1234" }).success).toBe(false);
      const parsed = v.parse(kind.params, { ...params, value: "token-inventado-1234" });
      expect(kind.text(parsed)).not.toContain("token-inventado-1234");
    },
  );

  it("S3 SRV-2: the project of the requests changed says which one it is now, never by an email", () => {
    const changed = { who: "Usuario de prueba", repo: "dueno/pedidos" };
    expect(issuesRepoChanged.text(changed)).toBe(
      "Usuario de prueba cambió el proyecto de GitHub de los pedidos de lectores a dueno/pedidos.",
    );
    expect(v.safeParse(issuesRepoChanged.params, { ...changed, who: "usuario1@ejemplo.com" }).success).toBe(
      false,
    );
    expect(v.safeParse(issuesRepoChanged.params, { ...changed, repo: "dueno/.." }).success).toBe(false);
  });

  it("ADR-0034 §1: the AI model chosen; also in a notice left when the kind of account was chosen with it", () => {
    const chosen = { who: "Usuario de prueba", model: "gemini-3.5-flash-lite", plan: "free" };
    expect(aiModelChanged.text(v.parse(aiModelChanged.params, chosen))).toBe(
      "Usuario de prueba eligió Gemini 3.5 Flash-Lite para leer las fotos.",
    );
    expect(v.safeParse(aiModelChanged.params, { ...chosen, model: "otro" }).success).toBe(false);
  });

  it("ADR-0067 §9: the AI model of the suppliers' lists", () => {
    const chosen = v.parse(recipeModelChanged.params, { who: "Usuario de prueba", model: "claude-opus-5-6" });
    expect(recipeModelChanged.text(chosen)).toBe(
      "Usuario de prueba eligió Claude Opus 5.6 para las listas de proveedores nuevas.",
    );
  });
});
