// The security of the routes without a session (ADR-0043 §4, RF-CF-21; S7 UI-5): the only ones open are these, so a
// new one is decided on purpose here; and the installation's answers one word: no host, version, email nor path.
import { afterEach, describe, expect, it, vi } from "vitest";
import { featureModules } from "./featureModules";
import { featureRoutes } from "./featureRoutes";
import { testApp } from "./testApp";

const open = [
  "GET /api/login/google",
  "GET /api/login/google/callback",
  "GET /api/login/installation",
  "GET /api/privacy/contact",
  "POST /api/login/fingerprint/options",
  "POST /api/login/fingerprint/unlock",
  "POST /api/login/qr/approve",
  "POST /api/login/qr/confirm",
  "POST /api/login/qr/connect",
  "POST /api/login/qr/enter",
  "POST /api/login/qr/new",
  "POST /api/login/qr/options",
  "POST /api/login/qr/read",
  "POST /api/login/qr/refuse",
  "POST /api/login/qr/wait",
  "POST /api/payslips/page/challenge",
  "POST /api/payslips/page/open",
  "POST /api/payslips/page/phone/read",
  "POST /api/payslips/page/phone/save",
];

afterEach(() => vi.unstubAllEnvs());

describe("the routes without a session", () => {
  it("ADR-0043 §4: they are these and no other", () => {
    const modules = Object.fromEntries(
      Object.entries(featureModules.publicRoutes).map(([path, { publicRoutes }]) => [
        path.replace("publicRoutes.ts", "routes.ts"),
        { routes: publicRoutes },
      ]),
    );
    const found = featureRoutes(modules).map(({ method, path }) => `${method} ${path}`);
    expect(found.sort()).toEqual(open);
  });

  it.each([
    ["produccion", "usual"],
    ["pruebas", "usual"],
    ["preproduccion", "preproduction"],
    ["", "unknown"],
    ["preproduccion ", "unknown"],
    ["ruta/o-secreto-pegado-ahi", "unknown"],
    [undefined, "unknown"],
  ])(
    "RF-CF-21 (S7 UI-5): with BACKUP_ENVIRONMENT=%j, signed out, the installation is %j and nothing else is told",
    async (environment, installation) => {
      vi.stubEnv("BACKUP_ENVIRONMENT", environment);
      const { request } = await testApp();
      const response = await request("/api/login/installation", { headers: { Cookie: "" } });
      expect([response.status, response.headers.get("Cache-Control")]).toEqual([
        200,
        "private, no-store, no-transform",
      ]);
      expect(await response.text()).toBe(JSON.stringify({ installation }));
    },
  );
});
