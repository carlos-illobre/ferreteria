// RF-CF-27: «Cómo renovarla» of Anomalías comes here with ?renew: the steps open at once, if there is a key to renew, and
// it leaves the address (only GitHub's key says when it expires), so coming back does not open them again.
import type { SecretShown } from "@shared/secrets/types";
import type { SecretAsking } from "./createSecrets";

export const renewAsked = (secrets: readonly SecretShown[]): SecretAsking | null => {
  const url = new URL(location.href);
  if (!url.searchParams.has("renew")) return null;
  url.searchParams.delete("renew");
  history.replaceState(history.state, "", url);
  const loaded = secrets.find(({ id, state }) => id === "githubIssuesToken" && state !== "missing");
  return loaded ? { kind: "renew", id: loaded.id } : null;
};
