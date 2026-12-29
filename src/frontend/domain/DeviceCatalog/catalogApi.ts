// ADR-0029 §2–4, RF-LP-19: what the device asks the server about the catalog: the rows changed since its
// version, the whole catalog (gzipped, with how much has arrived) and «el catálogo cambió» (ADR-0030). Mocks
// mode puts mocks/catalogApi.ts in its place.
import { listenServerEvent } from "@lib/events/listenServerEvent";
import { http } from "@lib/http/http";
import { HttpError } from "@lib/http/HttpError";
import { httpSettings } from "@lib/http/httpSettings";
import { apiVersionHeader } from "@modules/request-guard/shared/protocol";
import type { CatalogChanges, FullCatalog } from "@shared/catalog/types";

// sellers: the mark of the best sellers it has (ADR-0029 §8); empty, none.
export const getChanges = (since: number, sellers: string): Promise<CatalogChanges> =>
  http.get(`/api/catalog/changes?since=${since}&sellers=${sellers}`);

// The gzip file as it arrives, telling how much of it came (0–100).
const readGzip = async (response: Response, onProgress: (percent: number) => void): Promise<Blob> => {
  const total = Number(response.headers.get("Content-Length")) || 0;
  const reader = (response.body as ReadableStream<Uint8Array>).getReader();
  const chunks: BlobPart[] = [];
  let received = 0;
  for (let part = await reader.read(); !part.done; part = await reader.read()) {
    chunks.push(part.value as Uint8Array<ArrayBuffer>);
    received += part.value.byteLength;
    if (total) onProgress(Math.min(100, (received * 100) / total));
  }
  return new Blob(chunks);
};

// http's own GET cannot tell the progress: this one asks with the same contract version.
export const getFull = async (onProgress: (percent: number) => void): Promise<FullCatalog> => {
  const response = await fetch("/api/catalog/full", {
    cache: "no-store",
    headers: { [apiVersionHeader]: String(httpSettings.apiVersion) },
  });
  if (!response.ok)
    throw new HttpError({
      kind: "loadFailed",
      status: response.status,
      code: null,
      message: response.statusText,
    });
  const gzip = await readGzip(response, onProgress);
  return new Response(
    gzip.stream().pipeThrough(new DecompressionStream("gzip")),
  ).json() as Promise<FullCatalog>;
};

// Only while the screen is visible (listenServerEvent closes the channel when hidden, RNF-14).
export const onCatalogChanged = (listener: () => void): (() => void) =>
  listenServerEvent("catalogChanged", listener, { onMissed: listener });

// RF-LP-19: a download cut by the connection goes on by itself when it comes back.
export const whenOnline = (listener: () => void): void =>
  addEventListener("online", listener, { once: true });
