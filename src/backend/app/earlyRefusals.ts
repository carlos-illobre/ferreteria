// ADR-0068 §1: what is refused before it reaches the app carries the security headers too: a Host that is none, refused by Hono's
// adapter, and what Node cannot read as a request. An answer of the app says each header again and its own wins (siteAnswer).
import type { Server, ServerResponse } from "node:http";
import type { Socket } from "node:net";
import { siteHeaders } from "@shared/security/siteHeaders";

const headers = Object.entries(siteHeaders);
// As Node says them by itself; anything else, 400.
const statuses: Readonly<Record<string, string>> = {
  HPE_HEADER_OVERFLOW: "431 Request Header Fields Too Large",
  HPE_CHUNK_EXTENSIONS_OVERFLOW: "413 Payload Too Large",
  ERR_HTTP_REQUEST_TIMEOUT: "408 Request Timeout",
};

const textOf = (code = ""): string =>
  [
    `HTTP/1.1 ${statuses[code] ?? "400 Bad Request"}`,
    "Connection: close",
    "Content-Length: 0",
    ...headers.map(([name, value]) => `${name}: ${value}`),
    "\r\n",
  ].join("\r\n");

export const earlyRefusals = (server: Server): void => {
  const answers = new WeakMap<Socket, ServerResponse>();
  server.prependListener("request", ({ socket }, answer) => {
    answers.set(socket, answer);
    for (const [name, value] of headers) answer.setHeader(name, value);
  });
  server.on("clientError", ({ code }: NodeJS.ErrnoException, stream) => {
    const socket = stream as Socket;
    const answer = answers.get(socket);
    // Never in the middle of an answer that is going out.
    const isHalfway = answer?.headersSent === true && !answer.writableFinished;
    if (socket.writable && !isHalfway) socket.write(textOf(code));
    socket.destroy();
  });
};
