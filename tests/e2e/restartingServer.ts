// End-to-end tests (ADR-0030 §1, ADR-0043): the tests' real server behind a proxy that, while the server restarts, cuts
// what was open and answers 502 to everything, as the one in production.
import { createServer, request, type IncomingMessage, type ServerResponse } from "node:http";
import { e2ePort } from "./e2eSession";

const port = e2ePort + 2;

export interface RestartingServer {
  origin: string;
  // What was asked while it was down.
  refused: string[];
  goDown: () => void;
  comeBack: () => void;
  close: () => Promise<void>;
}

export const restartingServer = async (): Promise<RestartingServer> => {
  let isDown = false;
  const refused: string[] = [];
  const open = new Set<ServerResponse>();
  const pass = (from: IncomingMessage, to: ServerResponse): void => {
    open.add(to);
    const { method, headers, url: path } = from;
    const call = request({ host: "127.0.0.1", port: e2ePort, method, headers, path }, (answer) => {
      to.writeHead(answer.statusCode ?? 500, answer.headers);
      answer.pipe(to);
    });
    call.on("error", () => to.destroy());
    to.on("close", () => {
      open.delete(to);
      call.destroy();
    });
    from.pipe(call);
  };
  const server = createServer((from, to) => {
    if (!isDown) return pass(from, to);
    refused.push(from.url ?? "");
    to.writeHead(502).end();
  });
  await new Promise<void>((done) => server.listen(port, done));
  return {
    origin: `http://localhost:${port}`,
    refused,
    goDown: () => {
      isDown = true;
      for (const answer of open) answer.destroy();
    },
    comeBack: () => void (isDown = false),
    close: async () => {
      server.closeAllConnections();
      await new Promise((done) => server.close(done));
    },
  };
};
