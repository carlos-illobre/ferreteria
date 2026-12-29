// ADR-0049 §3.4: a secret loaded, replaced or deleted leaves a notice for everyone who holds secrets.manage, at the top
// of the secrets screen, saying which secret and who, never its value nor an email.
import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { permissionCatalog } from "@shared/roles/permissionCatalog";
import { secretNoticeKinds } from "./secretNoticeKinds";

const kinds = Object.values(secretNoticeKinds);
const { issuesRepoChanged, secretExpiring, secretExpired, ...ofSecrets } = secretNoticeKinds;
const params = { who: "Usuario de prueba", secret: "githubIssuesToken" } as const;

describe("secretNoticeKinds", () => {
  it("ADR-0049 §3.4: every kind asks for secrets.manage, exclusive, and shows on the secrets screen", () => {
    expect(new Set(kinds.map(({ permission }) => permission))).toEqual(new Set(["secrets.manage"]));
    expect(permissionCatalog.exclusive.has("secrets.manage")).toBe(true);
    expect(new Set(kinds.map(({ place }) => place))).toEqual(new Set(["secrets", "secretsExpiry"]));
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

  it.each([secretExpiring, secretExpired])(
    "RF-CF-27 ADR-0049 §3.1: the notice of one that expires has its day and no field for a value",
    (kind) => {
      const told = { secret: "githubIssuesToken", day: "2027-12-29" };
      expect(v.safeParse(kind.params, told).success).toBe(true);
      expect(v.safeParse(kind.params, { ...told, day: "token-inventado-1234" }).success).toBe(false);
      expect(kind.text(v.parse(kind.params, { ...told, value: "token-inventado-1234" }))).toMatch(
        /^La clave de GitHub de los pedidos de lectores ven.+ 29\/12\/2027/,
      );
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
});
