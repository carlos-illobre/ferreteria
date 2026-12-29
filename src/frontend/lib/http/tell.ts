// Something the page tells the server by itself (an error of its own, RF-AN-07), apart from the client of what the
// person does (http.ts): whatever the answer, or without one, nothing happens on the screen, nothing is kept and it
// never goes again (S5 UI-7). Says whether the server took it, for whoever kept it until then.
import { apiVersionHeader, idempotencyKeyHeader } from "@modules/request-guard/shared/protocol";
import { httpSettings } from "./httpSettings";

export const tell = async (path: string, body: unknown): Promise<boolean> => {
  const headers = {
    "Content-Type": "application/json",
    [apiVersionHeader]: String(httpSettings.apiVersion),
    [idempotencyKeyHeader]: crypto.randomUUID(),
  };
  // The answer is read and dropped: unread, the browser keeps the request open.
  return fetch(path, { method: "POST", body: JSON.stringify(body), cache: "no-store", headers })
    .then(async (response) => {
      await response.arrayBuffer();
      return response.ok;
    })
    .catch(() => false);
};
