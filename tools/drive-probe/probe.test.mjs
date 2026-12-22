// Tests of the Drive probe (ADR-0048 §13; RF-CF-05, RF-CF-11) with node:test, against a fake Google
// (fakeGoogle.mjs), never the real one: each point of §13 reaches its row of the table, a point that does not hold
// says NO, and the client secret, Google's codes, the tokens and the upload address never reach the output nor the
// pages. Run: node --test tools/drive-probe/ (pnpm checks).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { createServer } from "node:http";
import { describe, test } from "node:test";
import { fakeGoogle, SECRETS } from "./fakeGoogle.mjs";
import { cli, idOf, probe } from "./probe.mjs";

const local = (address) => address.replace("//localhost:", "//127.0.0.1:");
const get = async (address) => (await fetch(local(address))).text();
const post = async (base, fields) =>
  (await fetch(local(base), { method: "POST", body: new URLSearchParams(fields) })).text();
const keyOf = (html) => /name="key" value="([0-9a-f]+)"/.exec(html)[1];
const googleLink = (html) => /href="(https:\/\/accounts[^"]+)"/.exec(html)[1].replaceAll("&#38;", "&");

// The probe on a free port, with a small file so the tests are quick (still three parts of 256 KiB).
const start = (google, extra = {}) => {
  const logs = [];
  const pages = [];
  const controller = new AbortController();
  let opened;
  const base = new Promise((resolve) => (opened = resolve));
  const log = (line) => {
    logs.push(line);
    const address = /http:\/\/localhost:\d+\//.exec(line);
    if (address) opened(address[0]);
  };
  const client = { clientId: "client-1", clientSecret: SECRETS["client-1"] };
  const done = probe({
    client,
    port: 0,
    fetch: google.fetch,
    log,
    signal: controller.signal,
    size: 600_000,
    chunkSize: 256 * 1024,
    ...extra,
  });
  const keep = async (page) => (pages.push(await page), pages.at(-1));
  return { logs, pages, controller, done, base, keep };
};

const table = (run) => run.logs.at(-1);
const row = (run, number) =>
  table(run)
    .split("\n")
    .find((line) => line.startsWith(`| ${number} |`));

// Nothing secret is in what the owner sees or pastes back.
const assertNoSecrets = (google, run) => {
  const shown = [...run.logs, ...run.pages].join("\n");
  for (const secret of [...Object.values(SECRETS), "TOKEN-", "CODE-", "SESSION-", "upload_id"])
    assert.ok(!shown.includes(secret), secret);
  assert.ok(google.calls.length > 0);
};

// The owner's whole path through the pages, with the fake Google's consent in between.
const walk = async (google, run, { move = true, account = "account-1" } = {}) => {
  const base = await run.base;
  const first = await run.keep(get(base));
  const key = keyOf(first);
  assert.match(await run.keep(get(google.authorize(googleLink(first)))), /Mové la carpeta/);
  if (move) google.move("sonda-drive");
  assert.match(await run.keep(post(base, { key })), /Hacé una copia/);
  const copy = google.copyAsOwner("sonda-drive-40mb.db.gz");
  const link = `https://drive.google.com/file/d/${copy}/view?usp=sharing`;
  const second = await run.keep(post(base, { key, link }));
  assert.match(second, /Segundo proyecto/);
  const fields = { key, clientId: " client-2 ", clientSecret: SECRETS["client-2"] };
  const again = await run.keep(post(base, fields));
  return run.keep(get(google.authorize(googleLink(again), account)));
};

describe("the probe, every point as ADR-0048 says", () => {
  test("RF-CF-05, RF-CF-11, ADR-0048 §13: all 17 points hold, both permissions are revoked", async () => {
    const google = fakeGoogle();
    const run = start(google);
    assert.match(await walk(google, run), /Listo: la sonda probó todo/);
    assert.equal(await run.done, 0);
    assert.equal(table(run).match(/\| sí \|/g).length, 17);
    assert.match(table(run), /Todo coincide con ADR-0048\./);
    assert.match(row(run, 4), /Subió 0\.6 MB en [\d.]+ s \([\d.]+|Infinity MB\/s\), en partes de 0\.25 MiB/);
    assert.match(row(run, 6), /Lo informa y es igual/);
    assert.match(row(run, 14), /Carpeta: HTTP 404; marca: HTTP 404; listar: HTTP 404/);
    assert.match(row(run, 17), /2 de 2/);
    assert.equal(google.revoked.length, 2);
    assertNoSecrets(google, run);
    run.controller.abort();
  });

  test("ADR-0048 §9.3: no sha256Checksum is fine, a lost part is sent again, an empty list is not seeing", async () => {
    const google = fakeGoogle({ sha256: "missing", dropFirstChunk: true, listEmpty: true });
    const run = start(google);
    await walk(google, run);
    assert.equal(await run.done, 0);
    assert.match(row(run, 6), /No lo informa \| sí/);
    assert.match(row(run, 14), /listar: 0 archivo\(s\) \| sí/);
  });
});

describe("a point that does not hold says NO", () => {
  test("RF-CF-11, ADR-0048 §2 and §11.6: what leaks, differs or stays is reported", async () => {
    const options = {
      leak: true,
      strayFile: true,
      sha256: "wrong",
      wrongSize: true,
      corruptDownload: true,
      markerSwap: true,
    };
    const extra = { dropAppProperties: true, trashIgnored: true, deleteKeeps: true, revokeStatus: 400 };
    const google = fakeGoogle({ ...options, ...extra });
    const run = start(google);
    await walk(google, run, { move: false, account: "account-2" });
    assert.equal(await run.done, 1);
    const expected = {
      3: "No se movió; la marca no es la escrita",
      5: "Distintos",
      6: "Lo informa y es distinto",
      7: "No lo guarda",
      8: "Ve 3 archivo(s), no justo la marca y el subido",
      9: "otro SHA-256",
      10: "La ve",
      11: "Aparece",
      12: "La mandó a la papelera",
      13: "No: entraste con otra cuenta",
      14: "listar: 4 archivo(s)",
      15: "No quedó en la papelera",
      16: "después, pedirlos: HTTP 200 y 200",
      17: "0 de 2",
    };
    for (const [number, text] of Object.entries(expected))
      assert.match(row(run, number), new RegExp(`${text.replace(/[()]/g, "\\$&")}.*\\*\\*NO\\*\\*`));
    assert.match(
      table(run),
      /No coinciden o no se probaron: 3, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17\./,
    );
  });

  test("ADR-0048 §11.6: a pasted text that is not the owner's copy is asked again", async () => {
    const google = fakeGoogle();
    const run = start(google);
    const base = await run.base;
    const first = await get(base);
    const key = keyOf(first);
    await get(google.authorize(googleLink(first)));
    google.move("sonda-drive");
    await post(base, { key });
    assert.match(await post(base, { key, link: "hola" }), /No encontré un vínculo de Drive/);
    const own = google.byName("sonda-drive-40mb.db.gz").id;
    assert.match(
      await post(base, { key, link: `https://drive.google.com/open?id=${own}` }),
      /Ese es un archivo de la sonda/,
    );
    assert.match(await post(base, { key }), /No encontré un vínculo/);
    run.controller.abort();
    assert.equal(await run.done, 1);
    assert.match(table(run), /La sonda se cortó: Cortaste la sonda con Ctrl\+C\./);
    assert.match(row(run, 10), /No se probó \| \*\*NO\*\*/);
  });
});

describe("the probe stops cleanly", () => {
  const failures = [
    [
      { failCreate: "accessNotConfigured" },
      "HTTP 403 (accessNotConfigured): falta habilitar «Google Drive API»",
    ],
    [{ failCreate: "status" }, "HTTP 403 (PERMISSION_DENIED)"],
    [{ failCreate: "html" }, "Google respondió HTTP 500"],
  ];
  for (const [options, message] of failures)
    test(`a Google error on a point fails that point and revokes: ${message}`, async () => {
      const google = fakeGoogle(options);
      const run = start(google);
      const first = await get(await run.base);
      assert.match(await run.keep(get(google.authorize(googleLink(first)))), /La sonda se cortó/);
      assert.equal(await run.done, 1);
      assert.ok(row(run, 1).includes(`Falló: Google respondió ${message.replace("Google respondió ", "")}`));
      assert.match(row(run, 2), /No se probó/);
      assert.match(row(run, 17), /1 de 1 \| sí/);
      assertNoSecrets(google, run);
    });

  test("a wrong client secret or drive.file left unticked stops before any point", async () => {
    for (const [extra, options, message] of [
      [
        { client: { clientId: "client-1", clientSecret: "wrong" } },
        {},
        /HTTP 401 \(invalid_client\): el ID de cliente/,
      ],
      [{}, { scope: "openid" }, /quedó sin marcar el permiso de Drive/],
    ]) {
      const google = fakeGoogle(options);
      const run = start(google, extra);
      const first = await get(await run.base);
      assert.match(await get(google.authorize(googleLink(first))), message);
      assert.equal(await run.done, 1);
      assert.match(table(run), message);
    }
  });

  test("a foreign or refused return of Google shows the page again; the page's button stops the probe", async () => {
    const google = fakeGoogle();
    const run = start(google);
    const base = await run.base;
    const first = await get(base);
    const state = new URL(googleLink(first)).searchParams.get("state");
    assert.match(await get(`${base}?state=other&code=x`), /Google no devolvió el permiso/);
    assert.match(await get(`${base}?state=${state}&error=access_denied`), /Google no devolvió el permiso/);
    assert.match(
      await post(base, { key: keyOf(first), action: "cancel" }),
      /Cortaste la sonda desde la página/,
    );
    assert.equal(await run.done, 1);
    assert.match(row(run, 17), /No hubo permiso que revocar \| sí/);
  });
});

describe("idOf", () => {
  test("ADR-0048 §11.6: the id of the owner's copy from what they paste", () => {
    const id = "1AbC-dEf_GhIjKlMnOp";
    assert.equal(idOf(`https://drive.google.com/file/d/${id}/view?usp=drive_link`), id);
    assert.equal(idOf(`https://drive.google.com/open?id=${id}`), id);
    assert.equal(idOf(`  ${id} `), id);
    assert.equal(idOf("hola"), null);
    assert.equal(idOf(""), null);
  });
});

describe("cli", () => {
  const env = { GOOGLE_CLIENT_ID: "client-1", GOOGLE_CLIENT_SECRET: SECRETS["client-1"] };
  const lines = () => {
    const logged = [];
    return { logged, log: (line) => logged.push(line) };
  };
  const freePort = async () => {
    const server = createServer();
    await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
    return { server, port: server.address().port };
  };

  test("a port outside 1024–65535 or a missing client is refused", async () => {
    for (const args of [[], ["abc"], ["80"], ["70000"], ["2000.5"]]) {
      const { logged, log } = lines();
      assert.equal(await cli(args, env, { fetch, log }), 1);
      assert.match(logged[0], /Uso: run\.sh <puerto>/);
    }
    for (const missing of [{}, { GOOGLE_CLIENT_ID: "x" }, { GOOGLE_CLIENT_SECRET: "y" }]) {
      const { logged, log } = lines();
      assert.equal(await cli(["5000"], missing, { fetch, log }), 1);
      assert.match(logged[0], /Falta GOOGLE_CLIENT_ID o GOOGLE_CLIENT_SECRET/);
    }
  });

  test("a port in use is said in plain words", async () => {
    const { server, port } = await freePort();
    if (port < 1024) return server.close();
    const { logged, log } = lines();
    assert.equal(await cli([String(port)], env, { fetch, log }), 1);
    assert.match(logged[0], new RegExp(`No pude usar el puerto ${port} \\(EADDRINUSE\\)`));
    server.close();
  });

  test("Ctrl+C stops it with the table, and the handler goes away", async () => {
    const { server, port } = await freePort();
    await new Promise((resolve) => server.close(resolve));
    const { logged, log } = lines();
    const done = cli([String(port)], env, { fetch: fakeGoogle().fetch, log });
    while (logged.length === 0) await new Promise((resolve) => setImmediate(resolve));
    assert.equal(process.listenerCount("SIGINT"), 1);
    process.emit("SIGINT");
    assert.equal(await done, 1);
    assert.match(logged.at(-1), /La sonda se cortó: Cortaste la sonda con Ctrl\+C\./);
    assert.equal(process.listenerCount("SIGINT"), 0);
  });

  test("main.mjs runs the command line", () => {
    const result = spawnSync(process.execPath, ["tools/drive-probe/main.mjs"], { encoding: "utf8", env: {} });
    assert.equal(result.status, 1);
    assert.match(result.stdout, /Uso: run\.sh <puerto>/);
  });
});
