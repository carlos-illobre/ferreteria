// A fake Google for the probe's tests, never the real one: OAuth with PKCE (RFC 7636) and Drive v3 as drive.file
// shows it (ADR-0048, «Verificación del comportamiento de Google»): each project sees only the files it created.
// `options` breaks it on purpose, to see the probe report each point that does not hold.
import { createHash } from "node:crypto";

export const SECRETS = { "client-1": "SECRET-ONE-x", "client-2": "SECRET-TWO-x" };
const projects = { "client-1": "p1", "client-2": "p2" };
const SCOPE = "https://www.googleapis.com/auth/drive.file";
const upload = "https://www.googleapis.com/upload/drive/v3/files";

const reply = (status, body, headers = {}) =>
  new Response(
    typeof body === "string" || body === null || Buffer.isBuffer(body) ? body : JSON.stringify(body),
    { status, headers },
  );
const hex = (algorithm, bytes) => createHash(algorithm).update(bytes).digest("hex");

export const fakeGoogle = (options = {}) => {
  const codes = new Map();
  const tokens = new Map();
  const files = new Map();
  const sessions = new Map();
  const revoked = [];
  const calls = [];
  let count = 0;
  const id = (prefix) => `${prefix}${String((count += 1)).padStart(12, "0")}`;
  const sees = (file, project) => file && (file.project === project || options.leak);
  const visible = (file, project) => sees(file, project) && !file.removed;

  const token = (body) => {
    const code = codes.get(body.get("code"));
    codes.delete(body.get("code"));
    if (SECRETS[body.get("client_id")] !== body.get("client_secret"))
      return reply(401, { error: "invalid_client" });
    const challenge = createHash("sha256").update(body.get("code_verifier")).digest("base64url");
    if (!code || code.challenge !== challenge || code.redirect !== body.get("redirect_uri"))
      return reply(400, { error: "invalid_grant" });
    const access = id("TOKEN-");
    tokens.set(access, code);
    return reply(200, { access_token: access, scope: options.scope ?? SCOPE, token_type: "Bearer" });
  };

  const metadata = (file) => ({
    id: file.id,
    parents: file.parents,
    size: String(file.bytes.length + (options.wrongSize ? 1 : 0)),
    md5Checksum: hex("md5", file.bytes),
    ...(options.sha256 === "missing"
      ? {}
      : { sha256Checksum: options.sha256 === "wrong" ? "0".repeat(64) : hex("sha256", file.bytes) }),
    appProperties: options.dropAppProperties ? undefined : file.appProperties,
    trashed: file.trashed,
  });

  const content = (file) => {
    if (file.mimeType === "application/json" && options.markerSwap) return '{"installId":"another"}';
    return options.corruptDownload && file.mimeType === "application/gzip"
      ? Buffer.from("other")
      : file.bytes;
  };

  const put = (session, init) => {
    const [, from, to, total] = /bytes (\d+)-(\d+)\/(\d+)/.exec(init.headers["content-range"]).map(Number);
    if (options.dropFirstChunk && !session.dropped) {
      session.dropped = true;
      return reply(308, null);
    }
    session.bytes = Buffer.concat([session.bytes.subarray(0, from), Buffer.from(init.body)]);
    if (to + 1 < total) return reply(308, null, { range: `bytes=0-${to}` });
    const file = { ...session.metadata, id: id("file"), bytes: session.bytes, project: session.project };
    files.set(file.id, file);
    return reply(200, { id: file.id });
  };

  const drive = async (url, init, project) => {
    const path = url.pathname.replace("/drive/v3", "");
    if (path === "/about") return reply(200, { user: { permissionId: tokens.get(bearer(init)).account } });
    if (path === "/files" && init.method === "POST") return createFolder(JSON.parse(init.body), project);
    if (path === "/files") return list(url, project);
    const file = files.get(path.replace("/files/", ""));
    if (!visible(file, project)) return reply(404, { error: { errors: [{ reason: "notFound" }] } });
    return change(url, init, file);
  };

  const createFolder = (body, project) => {
    if (options.failCreate === "html") return reply(500, "<html>oops</html>");
    if (options.failCreate === "status") return reply(403, { error: { status: "PERMISSION_DENIED" } });
    if (options.failCreate) return reply(403, { error: { errors: [{ reason: options.failCreate }] } });
    const folder = { ...body, id: id("folder"), parents: ["root-folder"], project, bytes: Buffer.alloc(0) };
    files.set(folder.id, folder);
    if (options.strayFile) {
      const stray = {
        name: "otro",
        id: id("stray"),
        parents: [folder.id],
        project: null,
        bytes: Buffer.alloc(0),
      };
      files.set(stray.id, stray);
    }
    return reply(200, { id: folder.id, parents: folder.parents });
  };

  const list = (url, project) => {
    const folderId = /'([^']+)' in parents/.exec(url.searchParams.get("q"))[1];
    if (!sees(files.get(folderId), project) && !options.listEmpty) return reply(404, {});
    const inside = [...files.values()].filter(
      (file) => file.parents?.includes(folderId) && visible(file, project) && !file.trashed,
    );
    return reply(200, { files: inside.map((file) => ({ id: file.id, name: file.name })) });
  };

  const change = (url, init, file) => {
    if (init.method === "PATCH") {
      file.trashed = !options.trashIgnored;
      return reply(200, { trashed: file.trashed });
    }
    if (init.method === "DELETE") {
      file.removed = !options.deleteKeeps;
      return reply(204, null);
    }
    return url.searchParams.get("alt") === "media" ? reply(200, content(file)) : reply(200, metadata(file));
  };

  const bearer = (init) => init.headers.authorization.replace("Bearer ", "");

  const fetch = async (address, init = {}) => {
    calls.push({ address: String(address), init });
    const url = new URL(address);
    if (url.href === "https://oauth2.googleapis.com/token") return token(init.body);
    if (url.href === "https://oauth2.googleapis.com/revoke") {
      revoked.push(init.body.get("token"));
      return reply(options.revokeStatus ?? 200, null);
    }
    const project = tokens.get(bearer(init))?.project;
    if (!project) return reply(401, { error: { errors: [{ reason: "authError" }] } });
    await options.gate?.();
    if (url.searchParams.has("upload_id")) return put(sessions.get(url.searchParams.get("upload_id")), init);
    if (url.href.startsWith(upload)) {
      const session = { metadata: JSON.parse(init.body), project, bytes: Buffer.alloc(0) };
      const sessionId = id("SESSION-");
      sessions.set(sessionId, session);
      return reply(
        200,
        { kind: "drive#file" },
        { location: `${upload}?uploadType=resumable&upload_id=${sessionId}` },
      );
    }
    return drive(url, init, project);
  };

  return {
    fetch,
    calls,
    revoked,
    // Google's consent page: the owner accepts with `account`; the address it sends the browser back to.
    authorize: (pageUrl, account = "account-1") => {
      const query = new URL(pageUrl).searchParams;
      const code = id("CODE-");
      const project = projects[query.get("client_id")];
      codes.set(code, {
        project,
        account,
        challenge: query.get("code_challenge"),
        redirect: query.get("redirect_uri"),
      });
      return `${query.get("redirect_uri")}?${new URLSearchParams({ state: query.get("state"), code, scope: SCOPE })}`;
    },
    // The owner's own moves and copies in Drive.
    byName: (name) => [...files.values()].find((file) => file.name === name),
    move: (name) => {
      [...files.values()].find((file) => file.name === name).parents = ["prueba-sonda-folder"];
    },
    copyAsOwner: (name) => {
      const original = [...files.values()].find((file) => file.name === name);
      const copy = { ...original, id: id("copy"), name: `Copia de ${name}`, project: null };
      files.set(copy.id, copy);
      return copy.id;
    },
  };
};
