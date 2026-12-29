// Google's OAuth and Gmail for the mail probe (ADR-0062 §7; RF-CR-03): plain fetch over HTTPS. An answer comes out only as its status and Google's short reason, never a body.
import { createHash, randomBytes } from "node:crypto";

export const SCOPE = "https://www.googleapis.com/auth/gmail.send";
const AUTH = "https://accounts.google.com/o/oauth2/v2/auth";
const TOKEN = "https://oauth2.googleapis.com/token";
const GMAIL = "https://gmail.googleapis.com";

// OAuth's error is a word; Gmail's, an object with its reasons.
const answerOf = async (response) => {
  const body = Object(await response.json().catch(() => null));
  const { error } = body;
  const reason = typeof error === "string" ? error : (error?.errors?.[0]?.reason ?? error?.status);
  return { status: response.status, reason: reason ?? null, body };
};

export const consentRequest = ({ clientId, redirectUri }) => {
  const verifier = randomBytes(32).toString("base64url");
  const state = randomBytes(16).toString("base64url");
  const query = new URLSearchParams({
    client_id: clientId,
    redirect_uri: redirectUri,
    response_type: "code",
    scope: `openid email ${SCOPE}`,
    state,
    code_challenge: createHash("sha256").update(verifier).digest("base64url"),
    code_challenge_method: "S256",
    access_type: "offline",
    prompt: "consent select_account",
  });
  return { url: `${AUTH}?${query}`, state, verifier };
};

const token = async (fetch, { clientId, clientSecret }, fields) => {
  const body = new URLSearchParams({ client_id: clientId, client_secret: clientSecret, ...fields });
  return answerOf(await fetch(TOKEN, { method: "POST", body }));
};

export const exchange = (fetch, { redirectUri, ...client }, { code, verifier }) =>
  token(fetch, client, {
    grant_type: "authorization_code",
    code,
    code_verifier: verifier,
    redirect_uri: redirectUri,
  });

export const refresh = (fetch, { refreshToken, ...client }) =>
  token(fetch, client, { grant_type: "refresh_token", refresh_token: refreshToken });

export const revoke = async (fetch, refreshToken) => {
  const body = new URLSearchParams({ token: refreshToken });
  return (await fetch("https://oauth2.googleapis.com/revoke", { method: "POST", body })).status;
};

// The verified address: the ID token comes from Google's own endpoint.
export const addressOf = (idToken) => {
  const claims = JSON.parse(Buffer.from(idToken.split(".")[1], "base64url").toString());
  return claims.email_verified ? claims.email : null;
};

const authorized = (accessToken) => ({ authorization: `Bearer ${accessToken}` });

export const send = async (fetch, accessToken, message) => {
  const headers = { ...authorized(accessToken), "content-type": "message/rfc822" };
  const url = `${GMAIL}/upload/gmail/v1/users/me/messages/send?uploadType=media`;
  return answerOf(await fetch(url, { method: "POST", headers, body: message }));
};

// What gmail.send must not let it do.
export const readBox = async (fetch, accessToken) =>
  answerOf(
    await fetch(`${GMAIL}/gmail/v1/users/me/messages?maxResults=1`, { headers: authorized(accessToken) }),
  );
