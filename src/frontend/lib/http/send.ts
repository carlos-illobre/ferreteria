// How http.ts sends a request: fetch, or something that does the same and also shows how it goes (sendLive).
export type Send = (path: string, init: RequestInit) => Promise<Response>;

// A file, and what sends it; without it, fetch.
export interface SeenFile {
  file: Blob;
  send?: Send | undefined;
}
