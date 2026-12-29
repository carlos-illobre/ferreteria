// Tests of the mail probe (ADR-0062 §7) with node:test, against an invented Google, never the real one: each point reaches the table, what does not hold says NO, the permission is looked at
// days later and given back at the end, and no key, token nor address reaches the output. Run: node --test tools/mail-probe/ (pnpm checks).
import assert from "node:assert/strict";
import { mkdirSync, readdirSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, test } from "node:test";
import { tempFolder } from "../tempFolder.ts";
import { cli } from "./probe.mjs";

const ADDRESS = "negocio@ejemplo.com";
const keys = { clientId: "cliente-de-prueba", clientSecret: "secreto-de-prueba" };
const json = (body, status = 200) => Response.json(body, { status });
const claims = (verified) =>
  `x.${Buffer.from(JSON.stringify({ email: ADDRESS, email_verified: verified })).toString("base64url")}.x`;

const google = (changes = {}) => {
  const seen = { messages: [], revoked: [] };
  const answers = {
    code: () =>
      json({
        ...{ access_token: "acceso-de-prueba", refresh_token: "refresco-de-prueba", id_token: claims(true) },
        scope: "openid https://www.googleapis.com/auth/gmail.send",
      }),
    refresh: () => json({ access_token: "otro-acceso" }),
    send: () => json({ id: "1" }),
    read: () => json({ error: { errors: [{ reason: "insufficientPermissions" }] } }, 403),
    ...changes,
  };
  const fetch = async (url, { body } = {}) => {
    if (url.endsWith("/revoke")) return (seen.revoked.push(body.get("token")), json({}));
    if (url.endsWith("/token")) return body.has("code") ? answers.code() : answers.refresh();
    if (!url.includes("/send")) return answers.read();
    seen.messages.push(body);
    return answers.send();
  };
  return { fetch, seen };
};

const bench = (fake) => {
  const folder = join(tempFolder(), "kept");
  mkdirSync(folder);
  const logs = [];
  let now = "2026-12-16T15:00:00.000Z";
  let opened;
  const base = new Promise((resolve) => (opened = resolve));
  const log = (line) => {
    logs.push(line);
    const address = /http:\/\/localhost:\d+\//.exec(line);
    if (address) opened(address[0].replace("localhost", "127.0.0.1"));
  };
  const deps = { fetch: fake.fetch, log, folder, clock: () => new Date(now) };
  return { logs, base, folder, setNow: (at) => (now = at), run: (...args) => cli(args, deps) };
};

// The owner's way through the pages.
const walk = async (one, query = (state) => `code=c&state=${state}`) => {
  const done = one.run("empezar", "0");
  const base = await one.base;
  const first = await (await fetch(base)).text();
  const key = /name="key" value="([0-9a-f]+)"/.exec(first)[1];
  const body = new URLSearchParams({ key, ...keys });
  const second = await (await fetch(base, { method: "POST", body })).text();
  const consent = new URL(/href="([^"]+)"/.exec(second)[1].replaceAll("&#38;", "&"));
  const last = await (await fetch(`${base}?${query(consent.searchParams.get("state"))}`)).text();
  return { status: await done, consent, last };
};

const assertNoSecrets = (text) => {
  for (const secret of [ADDRESS, ...Object.values(keys), "acceso-de-prueba", "refresco-de-prueba"])
    assert.ok(!text.includes(secret), secret);
};

describe("the mail probe", () => {
  test("it asks only to send, sends one mail to itself, cannot read, and keeps what it needs only for its user", async () => {
    const fake = google();
    const one = bench(fake);
    const { status, consent, last } = await walk(one);
    assert.equal(status, 0);
    assert.equal(
      consent.searchParams.get("scope"),
      "openid email https://www.googleapis.com/auth/gmail.send",
    );
    assert.equal(consent.searchParams.has("include_granted_scopes"), false);
    assert.equal(fake.seen.messages.length, 1);
    assert.match(fake.seen.messages[0], new RegExp(`^From: ${ADDRESS}\r\nTo: ${ADDRESS}\r\n`));
    assert.ok(!one.logs.at(-1).includes("**NO**"));
    assertNoSecrets(one.logs.join("\n") + last);
    assert.equal(statSync(join(one.folder, "sonda-correo.json")).mode & 0o777, 0o600);
  });

  test("what does not hold says NO, with Google's short reason", async () => {
    const one = bench(
      google({
        code: () => json({ access_token: "a", id_token: claims(false), scope: "openid" }),
        send: () => json({ error: { status: "PERMISSION_DENIED" } }, 403),
        read: () => new Response("x"),
      }),
    );
    await walk(one);
    const table = one.logs.at(-1);
    assert.equal(table.match(/\*\*NO\*\*/g).length, 4);
    assert.match(table, /HTTP 403 \(PERMISSION_DENIED\)/);
  });

  test("cancelled at Google, or with bad keys, it says so and keeps nothing", async () => {
    const cancelled = bench(google());
    assert.equal((await walk(cancelled, (state) => `error=access_denied&state=${state}`)).status, 1);
    assert.match(cancelled.logs.at(-1), /Google no devolvió el permiso/);
    const foreign = bench(google());
    assert.equal((await walk(foreign, () => "code=c&state=otro")).status, 1);
    const refused = bench(google({ code: () => json({ error: "invalid_client" }, 401) }));
    assert.equal((await walk(refused)).status, 1);
    assert.match(refused.logs.at(-1), /HTTP 401 \(invalid_client\)/);
    assert.deepEqual([...readdirSync(cancelled.folder), ...readdirSync(refused.folder)], []);
  });

  test("days later it says whether the permission goes on, and at the end it is given back and forgotten", async () => {
    let isCut = false;
    const refresh = () => (isCut ? json({ error: "invalid_grant" }, 400) : json({ access_token: "b" }));
    const fake = google({ refresh });
    const one = bench(fake);
    await walk(one);
    one.setNow("2026-12-25T15:00:00.000Z");
    assert.equal(await one.run("revisar"), 0);
    assert.match(one.logs.at(-1), /a los 9 días .* Sigue \|/);
    isCut = true;
    await one.run("revisar");
    assert.match(one.logs.at(-1), /Cortado: HTTP 400 \(invalid_grant\)/);
    assert.equal(await one.run("terminar"), 0);
    assert.deepEqual([fake.seen.revoked, readdirSync(one.folder)], [["refresco-de-prueba"], []]);
    assertNoSecrets(one.logs.join("\n"));
  });

  test("an order it does not know, no port, or nothing started: it says what to do", async () => {
    const one = bench(google());
    for (const args of [[], ["otra"], ["toString"], ["empezar"], ["empezar", "x"]])
      assert.equal(await one.run(...args), 1);
    assert.match(one.logs[0], /^Uso: /);
    assert.equal(await one.run("revisar"), 1);
    assert.match(one.logs.at(-1), /Primero hay que empezar/);
  });
});
