// The mail probe (ADR-0062 §7; CR1): with the business Gmail and its own Google project, whether personal mode works, whether the permission only sends, whether it outlives 7 days, and what
// happens when the password changes or the access is taken away. Runs on the server from the owner's own SSH terminal (run.sh, README.md). The keys and the permission stay in one file of
// the app's user until «terminar»; neither they nor the address reach the output.
import { randomBytes } from "node:crypto";
import { readFile, rm, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { join } from "node:path";
import { createBrowser } from "../drive-probe/browser.mjs";
import { addressOf, consentRequest, exchange, readBox, refresh, revoke, SCOPE, send } from "./google.mjs";
import { consentPage, finalPage, keysPage } from "./pages.mjs";

const FILE = "sonda-correo.json";
const dayMs = 24 * 60 * 60 * 1000;

const base64 = (text) => Buffer.from(text).toString("base64");

// To itself, with an accent in the subject, the text and the attachment's name.
const messageTo = (address) =>
  [
    `From: ${address}`,
    `To: ${address}`,
    `Subject: =?UTF-8?B?${base64("Sonda de correo: año y ñandú")}?=`,
    "MIME-Version: 1.0",
    'Content-Type: multipart/mixed; boundary="=_sonda"',
    "",
    "--=_sonda",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    "",
    base64("Si leés esto con acentos y un adjunto que abre, la sonda anduvo."),
    "--=_sonda",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64",
    'Content-Disposition: attachment; filename="prueba.txt";',
    " filename*=UTF-8''a%C3%B1o.txt",
    "",
    base64("Adjunto de la sonda."),
    "--=_sonda--",
    "",
  ].join("\r\n");

const said = ({ status, reason }) => `HTTP ${status}${reason ? ` (${reason})` : ""}`;
const row = (point, expected, result, isRight) =>
  `| ${point} | ${expected} | ${result} | ${isRight ? "sí" : "**NO**"} |`;
const head = ["| Punto | Esperado (ADR-0062) | Resultado | ¿Coincide? |", "|---|---|---|---|"];

const consented = async ({ fetch, browser, redirectUri, key }) => {
  browser.show(keysPage(key));
  const { clientId, clientSecret } = await browser.next("form");
  const client = { clientId: clientId.trim(), clientSecret: clientSecret.trim() };
  const consent = consentRequest({ clientId: client.clientId, redirectUri });
  browser.show(consentPage(consent.url));
  const { state, code } = await browser.next("callback");
  if (state !== consent.state || !code) throw new Error("Google no devolvió el permiso. Volvé a empezar.");
  const { body, ...answer } = await exchange(fetch, { ...client, redirectUri }, { code, ...consent });
  if (answer.status !== 200) throw new Error(`Google no aceptó las claves: ${said(answer)}.`);
  return { client, tokens: body };
};

const tried = async (
  { fetch },
  { access_token: accessToken, refresh_token: refreshToken, scope, id_token: idToken },
) => {
  const address = addressOf(idToken);
  const scopes = scope.split(" ");
  const sent = await send(fetch, accessToken, messageTo(address));
  const read = await readBox(fetch, accessToken);
  return [
    ...head,
    row(
      "El permiso para enviar",
      "Dado",
      scopes.includes(SCOPE) ? "Dado" : "Sin marcar",
      scopes.includes(SCOPE),
    ),
    row(
      "Un permiso que dura (de refresco)",
      "Dado",
      refreshToken ? "Dado" : "No vino",
      Boolean(refreshToken),
    ),
    row("Mandarse un correo con adjunto", "HTTP 200", said(sent), sent.status === 200),
    row("Leer la casilla", "Rechazado (HTTP 403)", said(read), read.status === 403),
  ];
};

const listening = async (server, port) => {
  await new Promise((resolve, reject) => server.once("error", reject).listen(port, "127.0.0.1", resolve));
  return `http://localhost:${server.address().port}/`;
};

const walked = async (deps, way) => {
  const { client, tokens } = await consented({ ...deps, ...way });
  const kept = { ...client, refreshToken: tokens.refresh_token, startedAt: deps.clock().toISOString() };
  await writeFile(join(deps.folder, FILE), JSON.stringify(kept), { mode: 0o600 });
  return tried(deps, tokens);
};

const start = async (deps, port) => {
  const key = randomBytes(16).toString("hex");
  const browser = createBrowser(key);
  const server = createServer(browser.handle);
  const redirectUri = await listening(server, port);
  deps.log(`Abrí ${redirectUri} en el navegador de tu computadora y seguí los pasos.`);
  const [table, failure] = await walked(deps, { browser, redirectUri, key }).then(
    (lines) => [lines, null],
    (error) => [null, error],
  );
  browser.finish(
    finalPage(failure?.message ?? "Fijate en el Gmail si llegó el correo, con sus acentos y su adjunto."),
  );
  server.close();
  if (failure) throw failure;
  return table;
};

const keptOf = async (folder) => {
  const text = await readFile(join(folder, FILE), "utf8").catch(() => null);
  if (text === null) throw new Error("Primero hay que empezar la sonda (README).");
  return JSON.parse(text);
};

const check = async ({ fetch, folder, clock }) => {
  const { startedAt, ...kept } = await keptOf(folder);
  const days = Math.floor((clock().getTime() - Date.parse(startedAt)) / dayMs);
  const answer = await refresh(fetch, kept);
  const isAlive = answer.status === 200;
  return [
    ...head,
    `| El permiso, a los ${days} días | Sigue, salvo que se haya cambiado la contraseña o sacado el acceso | ${isAlive ? "Sigue" : `Cortado: ${said(answer)}`} | Anotá qué hiciste antes |`,
  ];
};

const finish = async ({ fetch, folder }) => {
  const { refreshToken } = await keptOf(folder);
  const status = await revoke(fetch, refreshToken);
  await rm(join(folder, FILE));
  return [`Permiso devuelto a Google (HTTP ${status}) y claves borradas del servidor.`];
};

const orders = { empezar: start, revisar: check, terminar: finish };

export const cli = async ([order, port], deps) => {
  const run = Object.hasOwn(orders, order ?? "") ? orders[order] : null;
  if (!run || (run === start && !/^\d{1,5}$/.test(port ?? ""))) {
    deps.log("Uso: run.sh empezar <puerto> | revisar | terminar (README).");
    return 1;
  }
  try {
    const lines = await run(deps, Number(port));
    deps.log(
      [`## Sonda de correo (ADR-0062 §7), ${deps.clock().toISOString().slice(0, 10)}`, "", ...lines].join(
        "\n",
      ),
    );
    return 0;
  } catch (error) {
    deps.log(`La sonda se cortó: ${error.message}`);
    return 1;
  }
};
