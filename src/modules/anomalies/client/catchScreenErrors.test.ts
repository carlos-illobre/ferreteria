// RF-AN-05, RF-AN-07: the screens' catcher, with an invented target. It sends only errors of the application's own
// files, with the screen as declared, the message redacted and the frames without the site; at most 5 per load and
// each signature once; it never retries, a failure to send is swallowed, and stop() removes it.
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ScreenErrorReport } from "../shared/screenErrorSchema";
import { catchScreenErrors } from "./catchScreenErrors";

const own = "https://ejemplo.com/assets/index-a1.js";
const failure = (message: string, file = own, name = "TypeError"): Error => {
  const error = new Error(message);
  error.name = name;
  error.stack = `${name}: ${message}\n    at render (${file}:1:200)\n    at chrome-extension://abc/x.js:3:4`;
  return error;
};

let target: EventTarget;
let sent: ScreenErrorReport[];
let send: (report: ScreenErrorReport) => unknown;
let stop: () => void;

const settled = () => new Promise((resolve) => setTimeout(resolve));
const raise = (error: unknown) => target.dispatchEvent(Object.assign(new Event("error"), { error }));
const reject = (reason: unknown) =>
  target.dispatchEvent(Object.assign(new Event("unhandledrejection"), { reason }));

beforeEach(() => {
  target = new EventTarget();
  sent = [];
  send = (report) => sent.push(report);
  stop = catchScreenErrors({
    target,
    send: (report) => send(report),
    version: "1.4.0",
    screenOf: () => "/product/:id",
    isOwnFile: (file) => file.startsWith("https://ejemplo.com/"),
  });
});

describe("catchScreenErrors", () => {
  it("RF-AN-05: an uncaught error of its own files, with the declared screen, redacted and only its own frames", async () => {
    raise(failure("No user usuario1@ejemplo.com"));
    await settled();
    expect(sent).toEqual([
      {
        name: "TypeError",
        message: "No user …",
        screen: "/product/:id",
        frames: [{ file: "/assets/index-a1.js", fn: "render", line: 1, column: 200 }],
        version: "1.4.0",
        cause: "error",
      },
    ]);
  });

  it("RF-AN-05: a rejected promise, also with something that is not an Error", async () => {
    reject(failure("late"));
    reject({ stack: `at ${own}:1:1` });
    await settled();
    expect(sent.map(({ name, message, cause }) => [name, message, cause])).toEqual([
      ["TypeError", "late", "rejection"],
      ["Error", "", "rejection"],
    ]);
  });

  it("RF-AN-05: lines of the message that look like frames are left out, and its name is redacted", async () => {
    raise(failure(`Bad\n    at Juan (${own}:9:9)`, own, "Error of usuario1@ejemplo.com"));
    // Firefox and Safari: the stack without the message.
    raise(Object.assign(new Error("gone"), { stack: `render@${own}:1:200` }));
    await settled();
    expect(sent.map(({ name, frames }) => [name, frames.map(({ fn }) => fn)])).toEqual([
      ["Error of …", ["render"]],
      ["Error", ["render"]],
    ]);
  });

  it("RF-AN-05: «Script error.», extensions, other sites and values without a stack are left out", async () => {
    raise(null);
    raise(failure("from an extension", "chrome-extension://abc/content.js"));
    raise(failure("from another site", "https://otro.ejemplo.org/x.js"));
    reject("a plain string");
    reject(undefined);
    await settled();
    expect(sent).toEqual([]);
  });

  it("S5 UI-8: one raised in an extension that wraps the page's own functions is not the application's", async () => {
    const wrapped = new Error("Ana Diaz");
    wrapped.stack = `Error: Ana Diaz\n    at x (chrome-extension://abc/x.js:1:1)\n    at render (${own}:1:200)`;
    raise(wrapped);
    await settled();
    expect(sent).toEqual([]);
  });

  it("RF-AN-07: each signature once and at most 5 per load", async () => {
    raise(failure("Item 1 missing"));
    raise(failure("Item 2 missing"));
    for (const name of ["A", "B", "C", "D", "E", "F"]) raise(failure("boom", own, name));
    await settled();
    expect(sent.map(({ name }) => name)).toEqual(["TypeError", "A", "B", "C", "D"]);
  });

  it("RF-AN-07: a failure to send is swallowed and never retried; stop() removes the listeners", async () => {
    const attempts = vi.fn(() => Promise.reject(new Error("offline")));
    send = attempts;
    raise(failure("first"));
    await settled();
    send = () => {
      throw new Error("no network");
    };
    raise(failure("second"));
    await settled();
    expect(attempts).toHaveBeenCalledTimes(1);
    stop();
    send = (report) => sent.push(report);
    raise(failure("third"));
    reject(failure("fourth"));
    await settled();
    expect(sent).toEqual([]);
  });

  it("ADR-0052 §5: a file that is not an address is sent as it is, and every text is cut to its bound", async () => {
    stop();
    catchScreenErrors({
      target,
      send: (report) => sent.push(report),
      version: "v".repeat(50),
      screenOf: () => `/${"s".repeat(100)}`,
      isOwnFile: () => true,
    });
    raise(failure("x", "/assets/a.js", "No ".repeat(30)));
    await settled();
    expect(sent[0]).toMatchObject({ frames: [{ file: "/assets/a.js" }, { file: "/x.js" }] });
    expect([sent[0]?.name.length, sent[0]?.screen.length, sent[0]?.version.length]).toEqual([60, 80, 40]);
  });

  it("S5 UI-6: what the host expects (a refusal or no connection, which the server records itself) is never a screen error", async () => {
    const refused = failure("Something failed.", own, "HttpError");
    stop();
    stop = catchScreenErrors({
      target,
      send: (report) => send(report),
      version: "1.4.0",
      screenOf: () => "/orders",
      isOwnFile: (file) => file.startsWith("https://ejemplo.com/"),
      isExpected: (thrown) => thrown === refused,
    });
    reject(refused);
    raise(refused);
    reject(failure("really broken"));
    await settled();
    expect(sent.map(({ message }) => message)).toEqual(["really broken"]);
  });
});
