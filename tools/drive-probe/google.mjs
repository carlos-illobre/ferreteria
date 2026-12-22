// Google's OAuth and Drive v3 for the Drive probe (ADR-0048 §1, §3 and §9.3; RF-CF-05): plain fetch over HTTPS, no
// Google SDK, the token only in memory. An error carries only the HTTP status and Google's short reason, never a
// body nor a URL: a body could echo what was sent, and the upload address works as a key.
import { createHash, randomBytes } from "node:crypto";

export const SCOPE = "https://www.googleapis.com/auth/drive.file";
const AUTH = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN = "https://oauth2.googleapis.com/token";
const REVOKE = "https://oauth2.googleapis.com/revoke";
const API = "https://www.googleapis.com/drive/v3";
const UPLOAD = "https://www.googleapis.com/upload/drive/v3/files";
const FOLDER = "application/vnd.google-apps.folder";

// What the owner can do about a reason, in plain words.
const hints = {
  accessNotConfigured: "falta habilitar «Google Drive API» en ese proyecto (README, «Antes»)",
  invalid_client: "el ID de cliente o el secreto no son los de ese proyecto",
};

export class GoogleError extends Error {
  constructor(status, reason) {
    const hint = hints[reason];
    super(`Google respondió HTTP ${status}${reason ? ` (${reason})` : ""}${hint ? `: ${hint}` : ""}`);
    this.status = status;
  }
}

// OAuth errors are a string; Drive's, an object with its reasons.
const reasonOf = async (response) => {
  const { error } = await response.json().catch(() => ({}));
  return typeof error === "string" ? error : (error?.errors?.[0]?.reason ?? error?.status);
};

const expect = async (response, ok = [200]) => {
  if (ok.includes(response.status)) return response;
  throw new GoogleError(response.status, await reasonOf(response));
};

const base64url = (bytes) => bytes.toString("base64url");

// One consent: the address of Google's page, with its state and PKCE (RFC 7636). Online access only: no refresh
// token, so nothing outlives the run.
export const consentRequest = ({ clientId, redirectUri }) => {
  const verifier = base64url(randomBytes(32));
  const state = base64url(randomBytes(16));
  const query = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: SCOPE,
    state,
    code_challenge: base64url(createHash("sha256").update(verifier).digest()),
    code_challenge_method: "S256",
    access_type: "online",
    prompt: "consent",
  });
  return { url: `${AUTH}?${query}`, state, verifier };
};

// The access token and the scopes the owner granted.
export const exchangeCode = async (fetch, { clientId, clientSecret, redirectUri }, { code, verifier }) => {
  const body = new URLSearchParams({
    code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: redirectUri,
    grant_type: "authorization_code",
    code_verifier: verifier,
  });
  const response = await expect(await fetch(TOKEN, { method: "POST", body }));
  const { access_token: token, scope } = await response.json();
  return { token, scopes: scope.split(" ") };
};

export const revoke = async (fetch, token) =>
  (await fetch(REVOKE, { method: "POST", body: new URLSearchParams({ token }) })).status === 200;

// Where the upload goes on after a 308: past the last byte Google kept, or from the start if it kept none.
const nextOffset = (range) => (range ? Number(range.split("-")[1]) + 1 : 0);

export const driveClient = (fetch, token) => {
  const auth = { authorization: `Bearer ${token}` };
  const files = (path, query) => `${API}/files${path}?${new URLSearchParams(query)}`;
  const send = async (url, init, ok) => {
    const headers = { ...auth, "content-type": "application/json; charset=UTF-8", ...init.headers };
    return expect(await fetch(url, { ...init, headers }), ok);
  };
  const json = async (url, init, ok) => (await send(url, init, ok)).json();
  const hidden = [200, 403, 404];
  const listed = async (folderId) => {
    const q = `'${folderId}' in parents and trashed = false`;
    const response = await send(files("", { q, fields: "files(id,name)", pageSize: "100" }), {}, hidden);
    return { status: response.status, files: response.status === 200 ? (await response.json()).files : [] };
  };
  // Resumable upload (ADR-0048 §9.3), in parts of `chunkSize` bytes (a multiple of 256 KiB).
  const upload = async (metadata, bytes, chunkSize) => {
    const length = { "x-upload-content-length": String(bytes.length) };
    const url = `${UPLOAD}?uploadType=resumable&fields=id`;
    const started = await send(url, { method: "POST", body: JSON.stringify(metadata), headers: length });
    const session = started.headers.get("location");
    const from = async (offset) => {
      const end = Math.min(offset + chunkSize, bytes.length);
      const range = { ...auth, "content-range": `bytes ${offset}-${end - 1}/${bytes.length}` };
      const part = { method: "PUT", headers: range, body: bytes.subarray(offset, end) };
      const response = await expect(await fetch(session, part), [200, 201, 308]);
      if (response.status !== 308) return (await response.json()).id;
      return from(nextOffset(response.headers.get("range")));
    };
    return from(0);
  };
  return {
    // Who the account is, without its email.
    account: async () => (await json(`${API}/about?fields=user(permissionId)`, {})).user.permissionId,
    createFolder: (metadata) =>
      json(files("", { fields: "id,parents" }), {
        method: "POST",
        body: JSON.stringify({ ...metadata, mimeType: FOLDER }),
      }),
    get: (id, fields) => json(files(`/${id}`, { fields }), {}),
    statusOf: async (id) => (await send(files(`/${id}`, { fields: "id" }), {}, hidden)).status,
    list: listed,
    download: async (id) =>
      Buffer.from(await (await send(files(`/${id}`, { alt: "media" }), {})).arrayBuffer()),
    trash: async (id) => {
      const init = { method: "PATCH", body: JSON.stringify({ trashed: true }) };
      const response = await send(files(`/${id}`, { fields: "trashed" }), init, hidden);
      return { status: response.status, trashed: response.status === 200 && (await response.json()).trashed };
    },
    remove: async (id) => (await send(files(`/${id}`, {}), { method: "DELETE" }, [204, 403, 404])).status,
    upload,
  };
};
