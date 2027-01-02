// The end-to-end tests' server (ADR-0046, plan B8): the real backend, built frontend included, on a new database
// with the invented data of db/seed, a fixed clock and one session of the first invented user, so the browser
// enters with its cookie. Nothing of this reaches the server's code: no test routes.
import { createServer as createHttpServer, Server } from "node:http";
import { join } from "node:path";
import process from "node:process";
import { setTimeout as later } from "node:timers/promises";
import { createServer } from "vite";
import { frameHeaders } from "../../tools/vite/frameHeaders.ts";
import { tempFolder } from "../../tools/tempFolder.ts";

const { E2E_NOW, E2E_TOKEN, E2E_PHONE_TOKEN, E2E_BARE_PHONE_TOKEN, E2E_PORT } = process.env;
const { E2E_REMOVED_TOKEN, E2E_REMOVED_PHONE_TOKEN, E2E_EXPIRED_TOKEN } = process.env;
const { E2E_NO_ROLES_TOKEN, E2E_NO_ROLES_EMAIL, E2E_CONFIRMED_TOKEN, E2E_CONFIRMED_PHONE_TOKEN } =
  process.env;
const { E2E_OWNER_EMAIL, E2E_OWNER_TOKEN, E2E_OWNER_PHONE_TOKEN, E2E_OWNER_OLD_PHONE_TOKEN } = process.env;
const { E2E_PROCESSES_VIEW_TOKEN, E2E_PROCESSES_EDIT_TOKEN } = process.env;
const { E2E_PAYROLL_TOKEN, E2E_ACCOUNTANT_TOKEN, E2E_ISSUER_TOKEN } = process.env;
const { E2E_CAREFUL_TOKEN, E2E_CAREFUL_PHONE_TOKEN, E2E_MANAGER_TOKEN, E2E_MANAGER_PHONE_TOKEN } =
  process.env;
const { E2E_SLOW_LEAVER_TOKEN, E2E_OFFLINE_LEAVER_TOKEN } = process.env;
const {
  E2E_SALE_LEAVER_TOKEN,
  E2E_UNSENT_LEAVER_TOKEN,
  E2E_UNKNOWN_LEAVER_TOKEN,
  E2E_LOSER_TOKEN,
  E2E_BACK_TOKEN,
} = process.env;
const { E2E_RECEIPT_TOKEN, E2E_OFFLINE_SELLER_TOKEN, E2E_CUT_LEAVER_TOKEN } = process.env;
const { E2E_ANA_TOKEN, E2E_ANA_PHONE_TOKEN, E2E_BETO_TOKEN } = process.env;
const { E2E_LEAVING_EMAIL, E2E_LEAVING_PHONE_TOKEN } = process.env;
const { E2E_OWNER_ONLY_TOKEN, E2E_OWNER_ONLY_EMAIL } = process.env;
const now = new Date(E2E_NOW);
const weekLater = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString();
const monthLater = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();
const dayEnd = new Date(`${now.toISOString().slice(0, 10)}T23:59:59.999-03:00`).toISOString();
const minuteAgo = new Date(now.getTime() - 60 * 1000).toISOString();

// The backend's modules as `pnpm dev:full` loads them (their globs and aliases need Vite).
const vite = await createServer({
  configFile: "vite.backend.config.ts",
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: "custom",
  optimizeDeps: { noDiscovery: true, entries: [] },
});
const load = (path) => vite.ssrLoadModule(path);

// The clock is fixed, so the minutes the fingerprints are counted in never end, and the whole run puts more than an
// account may in them (S11 SRV-6): only here, no cap (it has its own test, goodFingerprints.test.ts). Before the
// sign-in module's setup reads it.
const { securityLimits } = await load("/src/shared/security/securityLimits.ts");
securityLimits.fingerprintsPerAccount = Infinity;
// Nor for the keys tested, one for each way the AI answers (readingCaps.test.ts).
securityLimits.keyTestsPerAccountHour = Infinity;

// The clock is fixed, so the machine's seconds are too: with them going on it would have jumped, and the cash registers would stop moving
// by themselves (RNF-33, RF-VE-13).
const { machineUptime } = await load("/src/backend/app/machineUptime.ts");
machineUptime.seconds = () => 1_000_000;

// Playwright stops it with SIGTERM (gracefulShutdown), and a person with Ctrl + C: its folder goes with it.
for (const signal of ["SIGTERM", "SIGINT", "SIGHUP"]) process.once(signal, () => process.exit());
// ADR-0043 §3: every answer carries what Caddy adds in production (deploy/site.caddy), or what the browser blocks there
// (its Content-Security-Policy) would pass here.
const { emit } = Server.prototype;
Server.prototype.emit = function (name, ...args) {
  if (name === "request")
    for (const [header, value] of Object.entries(frameHeaders)) args[1].setHeader(header, value);
  return emit.call(this, name, ...args);
};

const dbFile = join(tempFolder(), "ferrebress.db");
const { seedFile } = await load("/src/backend/db/seed/seedFile.ts");
await seedFile(dbFile, now);

// ADR-0031 §2: the sessions as the sign-in leaves them (only the token's hash), for the first invented user: on the
// computer, and on the phone unlocked until 23:59 of the day in Argentina (RF-US-09); the second invented user's
// phone, the same way, with no fingerprint ever (RF-US-02: it registers one from the notice); the third user's
// computer and phone, whose account a test takes away (RF-US-31); a computer session of the first user that
// expired a minute ago; the computer of an account authorized without roles (RF-US-23), which only its test uses; and
// the first user's computer and phone already confirmed, for the secrets screen (RF-US-29).
const { openDatabase } = await load("/src/backend/db/dialect.ts");
const { hashToken } = await load("/src/modules/signin/server/hashToken.ts");
const { commonIds } = await load("/src/backend/db/seed/commonIds.ts");
const noRolesId = "00000000-0000-7000-8000-000000000004";
const session = (token, user, device, expiresAt, unlockedUntil = expiresAt) => ({
  token_hash: hashToken(token),
  user_id: commonIds.users[user] ?? noRolesId,
  device,
  expires_at: expiresAt,
  unlocked_until: unlockedUntil,
  created_at: now.toISOString(),
  confirmed_until: null,
  // Its name, as any session's (ADR-0050 §4): each one its own.
  ref: `e2e-${hashToken(token).slice(0, 12)}`,
});
// RF-US-29: a session that confirmed who acts a moment ago (the clock is fixed: it stays so for the whole run).
const confirmed = (method) => ({
  confirmed_until: new Date(now.getTime() + 5 * 60 * 1000).toISOString(),
  confirmed_with: method,
});
const db = openDatabase(dbFile);
await db
  .insertInto("authorized_user")
  .values({
    id: noRolesId,
    email: E2E_NO_ROLES_EMAIL,
    created_at: now.toISOString(),
    last_seen_at: null,
    removed_at: null,
  })
  .execute();
await db
  .insertInto("session")
  .values([
    session(E2E_TOKEN, 0, "computer", weekLater),
    session(E2E_PHONE_TOKEN, 0, "phone", monthLater, dayEnd),
    session(E2E_BARE_PHONE_TOKEN, 1, "phone", monthLater, dayEnd),
    session(E2E_REMOVED_TOKEN, 2, "computer", weekLater),
    session(E2E_REMOVED_PHONE_TOKEN, 2, "phone", monthLater, dayEnd),
    session(E2E_EXPIRED_TOKEN, 0, "computer", minuteAgo),
    session(E2E_NO_ROLES_TOKEN, 3, "computer", weekLater),
    { ...session(E2E_CONFIRMED_TOKEN, 0, "computer", weekLater), ...confirmed("phone") },
    { ...session(E2E_CONFIRMED_PHONE_TOKEN, 0, "phone", monthLater, dayEnd), ...confirmed("fingerprint") },
  ])
  .execute();
// RF-US-29: two more invented accounts for the test of the changes of power (no other test uses them): the fourth
// holds Administrador and is removed; the fifth is given Administrador.
await db
  .insertInto("authorized_user")
  .values(
    [4, 5].map((n) => ({
      id: `00000000-0000-7000-8000-00000000090${n}`,
      email: `usuario${n}@ejemplo.com`,
      created_at: now.toISOString(),
    })),
  )
  .execute();
await db
  .insertInto("user_role")
  .values({ user_id: "00000000-0000-7000-8000-000000000904", role_id: "admin" })
  .execute();
// RF-US-29, RF-US-33: an account with both fixed roles that never used a phone (confirmOnComputer.spec.ts only): its
// computer, its phone just signed in with Google, and a phone's session of it from 11 minutes ago.
const ownerId = "00000000-0000-7000-8000-000000000911";
await db
  .insertInto("authorized_user")
  .values({ id: ownerId, email: E2E_OWNER_EMAIL, created_at: now.toISOString() })
  .execute();
await db
  .insertInto("user_role")
  .values(["superAdmin", "admin"].map((role) => ({ user_id: ownerId, role_id: role })))
  .execute();
const owned = (token, device, expiresAt, unlockedUntil) => ({
  ...session(token, 0, device, expiresAt, unlockedUntil),
  user_id: ownerId,
});
const elevenMinutesAgo = new Date(now.getTime() - 11 * 60 * 1000).toISOString();
await db
  .insertInto("session")
  .values([
    owned(E2E_OWNER_TOKEN, "computer", weekLater),
    owned(E2E_OWNER_PHONE_TOKEN, "phone", monthLater, dayEnd),
    { ...owned(E2E_OWNER_OLD_PHONE_TOKEN, "phone", monthLater, dayEnd), created_at: elevenMinutesAgo },
  ])
  .execute();
// RF-PN-12: two more invented accounts, of Procesos only (no other test uses them; adminPartial adds the seventh):
// the eighth may only look at the diagrams, the ninth may also change them but not delete them.
const { businessRoles } = await load("/src/shared/roles/factoryRoles.ts");
const sells = ["sell.charge", "products.view", "sales.view", "sales.paper", "reports.view"];
const ownRoles = [
  { n: 8, name: "Mira procesos", permissions: ["processes.view"], token: E2E_PROCESSES_VIEW_TOKEN },
  {
    n: 9,
    name: "Dibuja procesos",
    permissions: ["processes.view", "processes.edit"],
    token: E2E_PROCESSES_EDIT_TOKEN,
  },
  // RF-RS-45: and one that loads people and fills in what the salaries need (payslips.spec.ts only).
  { n: 20, name: "Sueldos", permissions: ["payroll.review", "payroll.manage"], token: E2E_PAYROLL_TOKEN },
  { n: 21, name: "Revisa sueldos", permissions: ["payroll.review"], token: E2E_ACCOUNTANT_TOKEN },
  {
    ...{ n: 22, name: "Emite sueldos", token: E2E_ISSUER_TOKEN, isConfirmed: true },
    // With the fixed costs too: Costos shows both tabs and, under them, the ones of Recibos de sueldo (keyboardTabs).
    permissions: ["payroll.review", "payroll.manage", "payroll.issue", "expenses.manage"],
  },
  // RF-VE-15: one that sells, and chooses whether to confirm before charging (confirmCharge.spec.ts only).
  { n: 23, name: "Vende con cuidado", permissions: ["sell.charge"], token: E2E_CAREFUL_TOKEN },
  // RF-CF-28, RF-US-37: one that only looks at the numbers (largeText.spec.ts only).
  {
    ...{ n: 24, name: "Mira los números", token: E2E_MANAGER_TOKEN },
    permissions: businessRoles.find(({ name }) => name === "Gerente").permissions,
  },
  // RF-VE-19, RF-VE-20, RF-RE-06: two that sell on the same day (whoSold.spec.ts only).
  { n: 25, name: "Vende a la mañana", person: "Ana Prueba", permissions: sells, token: E2E_ANA_TOKEN },
  { n: 26, name: "Vende a la tarde", person: "Beto Prueba", permissions: sells, token: E2E_BETO_TOKEN },
];
for (const { n, name, person = null, permissions, token, isConfirmed } of ownRoles) {
  const userId = `00000000-0000-7000-8000-000000000${900 + n}`;
  const roleId = `00000000-0000-7000-8000-000000000${950 + n}`;
  await db
    .insertInto("authorized_user")
    .values({ id: userId, email: `usuario${n}@ejemplo.com`, name: person, created_at: now.toISOString() })
    .execute();
  await db
    .insertInto("role")
    .values({
      id: roleId,
      name,
      name_key: name.toLowerCase(),
      description: "",
      version: 1,
      created_at: now.toISOString(),
    })
    .execute();
  await db
    .insertInto("role_permission")
    .values(permissions.map((permission) => ({ role_id: roleId, permission })))
    .execute();
  await db.insertInto("user_role").values({ user_id: userId, role_id: roleId }).execute();
  await db
    .insertInto("session")
    .values({
      ...{ ...session(token, 0, "computer", weekLater), user_id: userId },
      ...(isConfirmed && confirmed("phone")),
    })
    .execute();
}
await db
  .insertInto("session")
  .values(
    [
      [E2E_CAREFUL_PHONE_TOKEN, "923"],
      [E2E_MANAGER_PHONE_TOKEN, "924"],
      [E2E_ANA_PHONE_TOKEN, "925"],
    ].map(([token, user]) => ({
      ...session(token, 0, "phone", monthLater, dayEnd),
      user_id: `00000000-0000-7000-8000-000000000${user}`,
    })),
  )
  .execute();
// RF-US-29 RF-US-32: an invented owner with only the two system roles, as right after the install (only its test
// uses it): it makes the business's role, gives it to itself and sells, never asked to confirm.
const ownerOnlyId = "00000000-0000-7000-8000-000000000910";
await db
  .insertInto("authorized_user")
  .values({ id: ownerOnlyId, email: E2E_OWNER_ONLY_EMAIL, created_at: now.toISOString() })
  .execute();
await db
  .insertInto("user_role")
  .values(["superAdmin", "admin"].map((role_id) => ({ user_id: ownerOnlyId, role_id })))
  .execute();
await db
  .insertInto("session")
  .values({ ...session(E2E_OWNER_ONLY_TOKEN, 0, "computer", weekLater), user_id: ownerOnlyId })
  .execute();
// RF-US-01 RF-US-02: an account whose access its own test takes away (computerLink.spec.ts only), with its phone.
const leavingId = "00000000-0000-7000-8000-000000000912";
await db
  .insertInto("authorized_user")
  .values({ id: leavingId, email: E2E_LEAVING_EMAIL, created_at: now.toISOString() })
  .execute();
await db
  .insertInto("session")
  .values({ ...session(E2E_LEAVING_PHONE_TOKEN, 0, "phone", monthLater, dayEnd), user_id: leavingId })
  .execute();
// S11 NEW-4: the computers that sign out for real (leaveSlowly.spec.ts and leaveWithSale.spec.ts only).
await db
  .insertInto("session")
  .values([
    session(E2E_SLOW_LEAVER_TOKEN, 0, "computer", weekLater),
    session(E2E_OFFLINE_LEAVER_TOKEN, 0, "computer", weekLater),
    session(E2E_UNKNOWN_LEAVER_TOKEN, 0, "computer", weekLater),
    session(E2E_SALE_LEAVER_TOKEN, 0, "computer", weekLater),
    session(E2E_LOSER_TOKEN, 0, "computer", weekLater),
    session(E2E_BACK_TOKEN, 0, "computer", weekLater),
    session(E2E_UNSENT_LEAVER_TOKEN, 0, "computer", weekLater),
    // CU-25: offlineDay.spec.ts and offlineOpen.spec.ts only.
    session(E2E_CUT_LEAVER_TOKEN, 0, "computer", weekLater),
    session(E2E_OFFLINE_SELLER_TOKEN, 0, "computer", weekLater),
  ])
  .execute();
// RF-SC-02: everybody sells as published, without the function; the offline tests switch it on (offlineChoice.ts).
const everybody = await db.selectFrom("authorized_user").select("id").execute();
await db
  .insertInto("user_offline")
  .values(everybody.map(({ id }) => ({ user_id: id, is_on_computer: 0, updated_at: now.toISOString() })))
  .execute();
// ADR-0047 §9 RF-US-21: the notice a start leaves when it gives the owner's account SuperAdministrador back.
const { openNotice } = await load("/src/backend/app/openNotice.ts");
const params = { roles: "SuperAdministrador", hasSignedIn: true };
await openNotice(db, { kind: "ownerRoles", params, now: new Date(minuteAgo) });
await db.destroy();

// ADR-0049 §3.5: GitHub, invented, so the server never reaches the real one. A token with «vencida» in it is not taken
// (401); one with «sin-permiso» reads the repository but may not write its issues (403); any other may
// (it edits a label) and opens issue 1. As the real one, an issue without a title is a 422 for every token. Every
// other address goes out as it is. RF-CF-27: one with «vence» in it expires ten days after the tests' now.
// ADR-0034 §2 and §9: and so are the AI providers: a key with «mala» in it is not taken; any other is, and every photo is read as the
// same invented document of its kind. A photo's answer comes written in pieces: at once, or, with «despacio» in the key, line by line
// with pauses, or, with «paso», each one once its test asks for it (aiPace.ts); with «cortada» it is cut in the middle of the last
// line, and with «muda» it goes silent there. With «parecido», the delivery note's lines have no code and say their product in short.
const { inventedDocuments } = await load("/src/backend/reading/mocks/inventedDocuments.ts");
const { fetch: realFetch, Headers, ReadableStream, Response, TextEncoder, URL } = globalThis;
const { documentAsks } = await load("/src/backend/reading/documentAsks.ts");
const text = (piece) => ({ content: { parts: [{ text: piece }] } });
const ai = {
  "https://generativelanguage.googleapis.com": {
    header: "x-goog-api-key",
    refused: [400, { error: { code: 400, details: [{ reason: "API_KEY_INVALID" }] } }],
    begins: [],
    piece: (written) => ({ candidates: [text(written)] }),
    ends: [{ candidates: [{ ...text(""), finishReason: "STOP" }] }],
  },
  "https://api.anthropic.com": {
    header: "x-api-key",
    refused: [401, { type: "error", error: { type: "authentication_error" } }],
    begins: [{ type: "message_start", message: { usage: { input_tokens: 1500 } } }, { type: "ping" }],
    piece: (written) => ({ type: "content_block_delta", delta: { type: "text_delta", text: written } }),
    ends: [
      { type: "message_delta", delta: { stop_reason: "end_turn" }, usage: { output_tokens: 250 } },
      { type: "message_stop" },
    ],
  },
};
// ADR-0034 §5: the longest silence, short enough to wait for it here.
const { readingWaits } = await load("/src/backend/reading/readingWaits.ts");
readingWaits.betweenPiecesMs = 4000;
const pauseMs = 1200;
// The beginning, each line (or each field, without lines) whole, half of the last one and the rest.
const piecesOf = (document) => {
  const text = JSON.stringify(document);
  const starts = [...text.matchAll(document.lines ? /\{"(?:written|code)"/g : /"\w+":/g)].map(
    ({ index }) => index,
  );
  const cuts = [...starts, starts.at(-1) + 20];
  return [0, ...cuts].map((from, at) => text.slice(from, cuts[at]));
};
const alikeNote = {
  ...inventedDocuments.deliveryNote,
  lines: ["TORN. AUTOPERF 8X1", "CINTA TORNILLO", "Llave térmica 2x16 A"].map((text, at) => ({
    ...inventedDocuments.deliveryNote.lines[at],
    ...{ code: null, text },
  })),
};
const askedOf = (body) =>
  Object.keys(documentAsks).find((kind) => body.includes(documentAsks[kind].is.split("\n")[0]));
// How many pieces the test let the AI write since its key was saved.
const pace = { allowed: 0 };
if (process.env.E2E_AI_PACE_PORT)
  createHttpServer((request, response) => {
    pace.allowed += 1;
    response.end();
  }).listen(Number(process.env.E2E_AI_PACE_PORT), "127.0.0.1");
const aiStream = async function* ({ begins, piece, ends }, { key, body }) {
  const document = key.includes("parecido") ? alikeNote : inventedDocuments[askedOf(body)];
  const written = piecesOf(document);
  // Before the first line it has the beginning; of a document without lines, nothing.
  const given = document.lines ? 0 : -1;
  const encoder = new TextEncoder();
  const event = (value) => encoder.encode(`data: ${JSON.stringify(value)}\n\n`);
  for (const value of begins) yield event(value);
  const last = written.length - 1;
  for (const [at, one] of written.entries()) {
    if (key.includes("despacio")) await later(pauseMs);
    while (key.includes("paso") && pace.allowed + given < at) {
      await later(50);
      // Something, so that nobody takes it for silent.
      yield event(piece(""));
    }
    if (at === last && key.includes("cortada")) throw new Error("The connection was cut.");
    if (at === last && key.includes("muda")) await new Promise(() => undefined);
    yield event(piece(one));
  }
  for (const value of ends) yield event(value);
};
const aiAnswer = (provider, { headers, signal, body }) => {
  const { header, refused, piece } = provider;
  const key = new Headers(headers).get(header);
  if (key.includes("mala")) return Response.json(refused[1], { status: refused[0] });
  // The test of a key sends no photo and takes the whole answer.
  if (!/"image\/webp"/.test(body)) {
    pace.allowed = 0;
    return Response.json(piece("{}"));
  }
  const events = aiStream(provider, { key, body });
  return new Response(
    new ReadableStream({
      start: (controller) =>
        signal?.addEventListener("abort", () => controller.error(new Error("aborted")), { once: true }),
      pull: async (controller) => {
        const { value, done } = await events.next();
        if (signal?.aborted) return;
        if (done) controller.close();
        else controller.enqueue(value);
      },
    }),
    { headers: { "Content-Type": "text/event-stream" } },
  );
};
const github = (status, body = {}, headers = {}) => new Response(JSON.stringify(body), { status, headers });
globalThis.fetch = async (input, init = {}) => {
  const provider = ai[new URL(String(input), "http://localhost").origin];
  if (provider) return aiAnswer(provider, init);
  if (!String(input).startsWith("https://api.github.com/")) return realFetch(input, init);
  const token = new Headers(init.headers).get("Authorization") ?? "";
  if (token.includes("vencida")) return github(401);
  if (String(input).includes("/labels?")) return github(200, [{ name: "bug" }]);
  const expiry = token.includes("vence") && {
    "github-authentication-token-expiration": "2026-12-26 15:00:00 UTC",
  };
  if (!init.method || init.method === "GET")
    return github(200, { has_issues: true, state: "open" }, expiry || {});
  if (init.method === "POST" && init.body === "{}") return github(422, { message: "Validation Failed" });
  if (token.includes("sin-permiso")) return github(403);
  return init.method === "PATCH" ? github(200) : github(201, { number: 1 });
};

// RF-RS-68: the server is not installed, so no mail goes out: the token of the first receipt sent is one the test knows (payslipsIssued.spec.ts).
const { receiptTokens } = await load("/src/backend/payslips/receiptTokens.ts");
const made = receiptTokens.make;
const known = [E2E_RECEIPT_TOKEN];
receiptTokens.make = () => known.shift() ?? made();

const { startServer } = await load("/src/backend/app/startServer.ts");
const { featureModules } = await load("/src/backend/app/featureModules.ts");
const config = {
  host: "127.0.0.1",
  port: Number(E2E_PORT),
  dbFile,
  staticDir: "dist/frontend",
  version: "e2e",
};
await startServer(config, featureModules, () => now);
