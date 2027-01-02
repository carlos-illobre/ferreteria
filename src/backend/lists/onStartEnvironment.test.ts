// RF-CF-26, RF-LP-04 (S7 SRV-5): a copy brings production's request for a parser and its issue to preproduction; the
// start there never reads nor writes that issue, even with a token loaded for a test.
import { afterEach, expect, it, vi } from "vitest";
import { onStart } from "./onStart";
import { pendingApp } from "./pendingFixtures";

vi.mock("./shippedRecipes", () => ({ shippedRecipes: [] }));
// RF-CF-27: the task of the day asks GitHub about the key too: not what is counted here.
vi.mock("@backend/app/checkSecretExpiry", () => ({ checkSecretExpiry: async () => undefined }));

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it.each([
  ["preproduccion", 0, "waiting"],
  ["", 0, "waiting"],
  ["produccion ", 0, "waiting"],
  // The one that asked reads the issue, closed, and comments on it.
  ["produccion", 2, "notRecognized"],
  ["pruebas", 2, "notRecognized"],
])(
  "RF-CF-26 (S7 SRV-5): with a token and the environment %j, the start calls GitHub %i times",
  { timeout: 20_000 },
  async (environment, calls, state) => {
    const github = vi.fn<typeof fetch>(async () => new Response(JSON.stringify({ state: "closed" })));
    vi.stubGlobal("fetch", github);
    vi.stubEnv("GITHUB_ISSUES_TOKEN", "made-up-token");
    vi.stubEnv("BACKUP_ENVIRONMENT", environment);
    const { db, filesDir } = await pendingApp(true);
    await onStart({ db, filesDir, clock: () => new Date("2026-12-17T15:00:00.000Z") }).then((later) =>
      later(),
    );
    const sheet = await db.selectFrom("supplier_sheet").select("parser_request_state").executeTakeFirst();
    expect([github.mock.calls.length, sheet?.parser_request_state]).toEqual([calls, state]);
  },
);
