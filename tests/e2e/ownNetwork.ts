// End-to-end tests: a computer that asks for its codes from a network of its own, as versionsServer does. A network holds 10
// live ones (ADR-0043 §5) and the tests' clock is fixed, so none ends by itself: what the other tests of the run asked for,
// in whichever order they come, takes no place of these.
import { request } from "node:http";
import type { BrowserContext, Route } from "@playwright/test";
import { e2ePort } from "./e2eSession";

type Answer = NonNullable<Parameters<Route["fulfill"]>[0]>;

const askFrom = (localAddress: string, route: Route): Promise<Answer> =>
  new Promise((resolve, reject) => {
    const asked = route.request();
    const { pathname: path, host, origin } = new URL(asked.url());
    void asked.allHeaders().then((headers) => {
      // What the browser adds after the page asks: the server checks that it comes from its own site.
      const own = { ...headers, host, origin };
      const where = { host: "127.0.0.1", port: e2ePort, localAddress, path };
      const call = request({ ...where, method: asked.method(), headers: own }, (answer) => {
        const parts: Buffer[] = [];
        answer.on("data", (part: Buffer) => parts.push(part));
        answer.on("end", () =>
          resolve({
            status: answer.statusCode ?? 500,
            headers: answer.headers as Record<string, string>,
            body: Buffer.concat(parts),
          }),
        );
      });
      call.on("error", reject);
      call.end(asked.postDataBuffer() ?? undefined);
    }, reject);
  });

export const ownNetwork = (context: BrowserContext): Promise<unknown> =>
  context.route("**/api/login/qr/new", async (route) => route.fulfill(await askFrom("127.0.0.23", route)));
