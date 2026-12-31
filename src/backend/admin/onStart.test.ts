// At start (ADR-0049 §4, RF-US-13): a public setting the database lacks is copied once from env; then the database
// rules and env changes nothing.
import { afterEach, describe, expect, it, vi } from "vitest";
import { saveIssuesRepo } from "@backend/app/issuesRepoFixtures";
import { postJson } from "@backend/app/postJson";
import { testApp, type TestApp } from "@backend/app/testApp";
import { onStart } from "./onStart";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});

const start = (app: TestApp): Promise<void> =>
  onStart({ db: app.db, filesDir: app.filesDir, clock: () => new Date("2026-12-17T12:00:00.000Z") });
const stored = ({ db }: TestApp): Promise<unknown[]> =>
  db.selectFrom("public_setting").select(["id", "value", "updated_at"]).orderBy("id").execute();
const contact = async ({ request }: TestApp): Promise<unknown> =>
  (await request("/api/privacy/contact", { headers: { Cookie: "" } })).json();

const withEnv = (email: string | undefined, repo: string | undefined): void => {
  vi.stubEnv("CONTACT_EMAIL", email);
  vi.stubEnv("GITHUB_ISSUES_REPO", repo);
};

describe("copying the public settings from env", () => {
  it("ADR-0049 §4 RF-US-13: with the table empty, env is copied, and Privacidad shows the email", async () => {
    const app = await testApp();
    withEnv(" consultas@ejemplo.com ", "dueno/pedidos");
    await start(app);
    const at = "2026-12-17T12:00:00.000Z";
    expect(await stored(app)).toEqual([
      { id: "contactEmail", value: "consultas@ejemplo.com", updated_at: at },
      { id: "issuesRepo", value: "dueno/pedidos", updated_at: at },
    ]);
    expect(await contact(app)).toMatchObject({ email: "consultas@ejemplo.com" });
  });

  it("ADR-0049 §4: with the table full, env changes nothing, also an emptied one", async () => {
    const app = await testApp();
    await app.request("/api/admin/publicData", postJson({ contactEmail: "" }));
    await saveIssuesRepo(app.db, "dueno/pedidos");
    withEnv("otro@ejemplo.com", "otro/proyecto");
    await start(app);
    expect(await stored(app)).toMatchObject([
      { id: "contactEmail", value: "" },
      { id: "issuesRepo", value: "dueno/pedidos" },
    ]);
    expect(await contact(app)).toMatchObject({ email: null });
  });

  it.each([[undefined], [""], ["  "]])(
    "ADR-0049 §4 RF-US-13: without either (env %j), nothing is copied and Privacidad says to ask at the shop",
    async (value) => {
      const app = await testApp();
      withEnv(value, value);
      await start(app);
      expect(await stored(app)).toEqual([]);
      expect(await contact(app)).toMatchObject({ email: null });
    },
  );

  it("ADR-0049 §4: one that breaks its rule is not copied, logged without its value", async () => {
    const app = await testApp();
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    withEnv("no-es-un-correo", "dueno/pedidos");
    await start(app);
    expect(await stored(app)).toMatchObject([{ id: "issuesRepo", value: "dueno/pedidos" }]);
    expect(error).toHaveBeenCalledWith("Datos públicos: CONTACT_EMAIL no es válido; no se copió.");
    expect(error.mock.calls.flat().join(" ")).not.toContain("no-es-un-correo");
  });
});
