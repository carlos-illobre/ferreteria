// The Drive probe (ADR-0048 §13; RF-CF-05, RF-CF-11): tries drive.file with a real Google client before anything is
// built on it, and prints the result table point by point. Runs on the test server from the owner's own SSH
// terminal (run.sh, README.md): the client secret, Google's code and the tokens never leave the machine nor reach
// the output, the tokens live only in memory and are revoked at the end.
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { createServer } from "node:http";
import { createBrowser } from "./browser.mjs";
import { consentRequest, driveClient, exchangeCode, revoke, SCOPE } from "./google.mjs";
import { connectPage, consents, copyPage, finalPage, movePage, secondPage } from "./pages.mjs";
import { createResults } from "./results.mjs";

const UPLOAD_NAME = "sonda-drive-40mb.db.gz";
const hash = (algorithm, bytes) => createHash(algorithm).update(bytes).digest("hex");
const seconds = (since) => (performance.now() - since) / 1000;

// A Drive file id out of what the owner pasted: a «Copiar vínculo» address or the id itself.
export const idOf = (text) => /(?:^|\/d\/|[?&]id=)([-\w]{10,})/.exec(text.trim())?.[1] ?? null;

// Google's page until it comes back with a code for this consent; then the token, which must carry drive.file.
const connect = async (run, { client, texts, consent }, warning) => {
  run.browser.show(connectPage(run.key, { ...texts, url: consent.url }, warning));
  const { state, code } = await run.browser.next("callback");
  if (state !== consent.state || !code)
    return connect(
      run,
      { client, texts, consent },
      "Google no devolvió el permiso. Volvé a entrar y aceptá.",
    );
  const redirectUri = run.redirectUri;
  const { token, scopes } = await exchangeCode(run.fetch, { ...client, redirectUri }, { code, ...consent });
  run.tokens.push(token);
  if (!scopes.includes(SCOPE))
    throw new Error("en la pantalla de Google quedó sin marcar el permiso de Drive.");
  return driveClient(run.fetch, token);
};

const consentFor = (run, client, texts) => {
  const consent = consentRequest({ clientId: client.clientId, redirectUri: run.redirectUri });
  return connect(run, { client, texts, consent }, "");
};

const createFolderAndMarker = async ({ results, chunkSize }, drive, made) => {
  await results.point("folder", async () => {
    const description = "Prueba de la sonda de Drive (ADR-0048 §13). Se borra al terminar la prueba.";
    Object.assign(made, await drive.createFolder({ name: "sonda-drive", description }));
    return ["Se creó", true];
  });
  await results.point("marker", async () => {
    made.installId = randomUUID();
    const marker = { app: "sonda-drive", environment: "pruebas", installId: made.installId, format: 1 };
    const bytes = Buffer.from(JSON.stringify({ ...marker, createdAt: new Date().toISOString() }));
    const metadata = { name: "marca-sonda-drive.json", parents: [made.id], mimeType: "application/json" };
    made.markerId = await drive.upload(metadata, bytes, chunkSize);
    return ["Se escribió", true];
  });
};

const checkMoved = async (run, drive, made) => {
  run.browser.show(movePage(run.key));
  await run.browser.next("form");
  await run.results.point("moved", async () => {
    const { parents } = await drive.get(made.id, "parents");
    const moved = parents[0] !== made.parents[0];
    const read = JSON.parse(await drive.download(made.markerId)).installId === made.installId;
    const text = `${moved ? "Se movió" : "No se movió"}; ${read ? "la ve y lee la marca" : "la marca no es la escrita"}`;
    return [text, moved && read];
  });
};

const uploadAndCheck = async ({ results, size, chunkSize }, drive, made) => {
  const bytes = randomBytes(size);
  const sha256 = hash("sha256", bytes);
  await results.point("upload", async () => {
    const since = performance.now();
    const metadata = {
      name: UPLOAD_NAME,
      parents: [made.id],
      mimeType: "application/gzip",
      appProperties: { sha256 },
    };
    made.fileId = await drive.upload(metadata, bytes, chunkSize);
    const took = seconds(since);
    const speed = `${(size / 1e6 / took).toFixed(1)} MB/s`;
    return [
      `Subió ${size / 1e6} MB en ${took.toFixed(1)} s (${speed}), en partes de ${chunkSize / 2 ** 20} MiB`,
      true,
    ];
  });
  const file = await drive.get(made.fileId, "size,md5Checksum,sha256Checksum,appProperties");
  await results.point("size", () => {
    const same = file.size === String(size) && file.md5Checksum === hash("md5", bytes);
    return [same ? "Iguales" : "Distintos", same];
  });
  await results.point("sha256", () => {
    if (file.sha256Checksum === undefined) return ["No lo informa", true];
    const same = file.sha256Checksum === sha256;
    return [same ? "Lo informa y es igual" : "Lo informa y es distinto", same];
  });
  await results.point("appProperties", () => {
    const kept = file.appProperties?.sha256 === sha256;
    return [kept ? "Lo guarda" : "No lo guarda", kept];
  });
  return sha256;
};

const listAndDownload = async ({ results }, drive, made, sha256) => {
  await results.point("list", async () => {
    const ids = (await drive.list(made.id)).files.map(({ id }) => id).sort();
    const both = ids.join() === [made.markerId, made.fileId].sort().join();
    return [
      `Ve ${ids.length} archivo(s)${both ? ": la marca y el subido" : ", no justo la marca y el subido"}`,
      both,
    ];
  });
  await results.point("download", async () => {
    const since = performance.now();
    const same = hash("sha256", await drive.download(made.fileId)) === sha256;
    return [`Bajó en ${seconds(since).toFixed(1)} s; ${same ? "mismo" : "otro"} SHA-256`, same];
  });
};

// The owner's link to the copy, until it names a file that is not the probe's own.
const askCopy = async (run, made, warning) => {
  run.browser.show(copyPage(run.key, made.id, warning));
  const id = idOf((await run.browser.next("form")).link ?? "");
  if (id && ![made.id, made.markerId, made.fileId].includes(id)) return id;
  const again = id
    ? "Ese es un archivo de la sonda: pegá el vínculo de la copia («Copia de …»)."
    : "No encontré un vínculo de Drive en lo que pegaste.";
  return askCopy(run, made, again);
};

const checkHandCopy = async (run, drive, made) => {
  const copyId = await askCopy(run, made, "");
  const { results } = run;
  await results.point("copyHidden", async () => {
    const status = await drive.statusOf(copyId);
    return [status === 200 ? "La ve" : `No la ve (HTTP ${status})`, status !== 200];
  });
  await results.point("copyNotListed", async () => {
    const listed = (await drive.list(made.id)).files.some(({ id }) => id === copyId);
    return [listed ? "Aparece" : "No aparece", !listed];
  });
  await results.point("copyUntouchable", async () => {
    const { status } = await drive.trash(copyId);
    return [status === 200 ? "La mandó a la papelera" : `No puede (HTTP ${status})`, status !== 200];
  });
};

const checkOtherProject = async (run, account, made) => {
  run.browser.show(secondPage(run.key));
  const { clientId = "", clientSecret = "" } = await run.browser.next("form");
  const other = await consentFor(
    run,
    { clientId: clientId.trim(), clientSecret: clientSecret.trim() },
    consents.second,
  );
  await run.results.point("sameAccount", async () => {
    const same = (await other.account()) === account;
    return [same ? "Sí" : "No: entraste con otra cuenta", same];
  });
  await run.results.point("otherProject", async () => {
    const folder = await other.statusOf(made.id);
    const marker = await other.statusOf(made.markerId);
    const list = await other.list(made.id);
    const blind = folder !== 200 && marker !== 200 && list.files.length === 0;
    const listed = list.status === 200 ? `${list.files.length} archivo(s)` : `HTTP ${list.status}`;
    return [`Carpeta: HTTP ${folder}; marca: HTTP ${marker}; listar: ${listed}`, blind];
  });
};

const trashAndDelete = async ({ results }, drive, made) => {
  await results.point("trash", async () => {
    const { trashed } = await drive.trash(made.fileId);
    return [trashed ? "Quedó en la papelera" : "No quedó en la papelera", trashed];
  });
  await results.point("delete", async () => {
    const statuses = [await drive.remove(made.fileId), await drive.remove(made.markerId)];
    const gone = [await drive.statusOf(made.fileId), await drive.statusOf(made.markerId)];
    const ok = statuses.every((status) => status === 204) && gone.every((status) => status === 404);
    return [`Borrar: HTTP ${statuses.join(" y ")}; después, pedirlos: HTTP ${gone.join(" y ")}`, ok];
  });
};

const steps = async (run, client) => {
  const drive = await consentFor(run, client, consents.first);
  const account = await drive.account();
  const made = {};
  await createFolderAndMarker(run, drive, made);
  await checkMoved(run, drive, made);
  const sha256 = await uploadAndCheck(run, drive, made);
  await listAndDownload(run, drive, made, sha256);
  await checkHandCopy(run, drive, made);
  await checkOtherProject(run, account, made);
  await trashAndDelete(run, drive, made);
};

const revokeAll = async ({ fetch, tokens, results }) => {
  const revoked = (await Promise.all(tokens.map((token) => revoke(fetch, token)))).filter(Boolean).length;
  const text = tokens.length === 0 ? "No hubo permiso que revocar" : `${revoked} de ${tokens.length}`;
  results.record("revoke", text, revoked === tokens.length);
};

const listen = (server, port) =>
  new Promise((resolve, reject) => {
    server.once("error", reject);
    server.listen(port, "127.0.0.1", resolve);
  });

// The whole run: 0 when every point is as ADR-0048 says. `client` is { clientId, clientSecret }.
export const probe = async ({ client, port, fetch, log, signal, size = 40e6, chunkSize = 8 * 2 ** 20 }) => {
  const key = randomBytes(16).toString("hex");
  const browser = createBrowser(key);
  const server = createServer(browser.handle);
  try {
    await listen(server, port);
  } catch ({ code }) {
    log(`No pude usar el puerto ${port} (${code}): elegí otro número y empezá de nuevo (README).`);
    return 1;
  }
  signal.addEventListener("abort", () => browser.stop("Cortaste la sonda con Ctrl+C."));
  const redirectUri = `http://localhost:${server.address().port}/`;
  const run = { browser, key, fetch, redirectUri, results: createResults(), tokens: [], size, chunkSize };
  log(`Abrí ${redirectUri} en el navegador de tu computadora y seguí los pasos. Para cortar: Ctrl+C.`);
  let failure = null;
  try {
    await steps(run, client);
  } catch (error) {
    failure = error.message;
    run.results.fail(failure);
  }
  await revokeAll(run);
  browser.finish(finalPage(failure ? `La sonda se cortó: ${failure}` : "Listo: la sonda probó todo."));
  await new Promise((resolve) => server.close(resolve));
  log(run.results.table(new Date().toISOString().slice(0, 10), failure));
  return run.results.allOk() ? 0 : 1;
};

// node main.mjs <port>, with GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET of the server's env (A6).
export const cli = async ([arg], env, { fetch, log }) => {
  const port = Number(arg);
  if (!Number.isInteger(port) || port < 1024 || port > 65535) {
    log("Uso: run.sh <puerto>, con un número entre 1024 y 65535 (README).");
    return 1;
  }
  const { GOOGLE_CLIENT_ID: clientId, GOOGLE_CLIENT_SECRET: clientSecret } = env;
  if (!clientId || !clientSecret) {
    log("Falta GOOGLE_CLIENT_ID o GOOGLE_CLIENT_SECRET en env del servidor (A6).");
    return 1;
  }
  const controller = new AbortController();
  const abort = () => controller.abort();
  process.once("SIGINT", abort);
  try {
    return await probe({ client: { clientId, clientSecret }, port, fetch, log, signal: controller.signal });
  } finally {
    process.off("SIGINT", abort);
  }
};
