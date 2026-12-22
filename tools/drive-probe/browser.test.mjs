// Tests of the probe's pages server (tools/drive-probe/browser.mjs, ADR-0048 §13) with node:test and made-up
// requests: an answer is taken only for the step on show and with the run's key, and a request that comes while the
// probe works, or a stop, waits for the next page instead of polling (RNF-28).
// Run: node --test tools/drive-probe/ (pnpm checks).
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { describe, test } from "node:test";
import { createBrowser } from "./browser.mjs";

const request = (url, body) =>
  Object.assign(Readable.from(body === undefined ? [] : [body]), {
    url,
    method: body === undefined ? "GET" : "POST",
  });
const response = () => {
  const sent = {};
  return { sent, writeHead: (status) => (sent.status = status), end: (html) => (sent.html = html) };
};
const visit = async (browser, url, body) => {
  const res = response();
  await browser.handle(request(url, body), res);
  return res.sent;
};

describe("the pages server", () => {
  test("another path is not found; a form without the key is refused", async () => {
    const browser = createBrowser("k");
    browser.show("page");
    assert.equal((await visit(browser, "/favicon.ico")).status, 404);
    assert.deepEqual(await visit(browser, "/", "key=other"), { status: 403, html: "page" });
  });

  test("an answer for another step shows the page; the right one is taken and waits for the next page", async () => {
    const browser = createBrowser("k");
    browser.show("form page");
    const asked = browser.next("form");
    assert.deepEqual(await visit(browser, "/?state=s&code=c"), { status: 200, html: "form page" });
    assert.deepEqual(await visit(browser, "/"), { status: 200, html: "form page" });
    const waiting = await visit(browser, "/", "key=k&link=x");
    assert.deepEqual(await asked, { key: "k", link: "x" });
    assert.deepEqual(waiting, {});
    browser.show("next page");
    assert.deepEqual(waiting, { status: 200, html: "next page" });
  });

  test("while the probe works a reload waits; a stop waits for the last page and rejects the next step", async () => {
    const browser = createBrowser("k");
    browser.show("first");
    const reload = await visit(browser, "/");
    assert.deepEqual(reload, {});
    const stop = await visit(browser, "/", "key=k&action=cancel");
    browser.stop("again");
    browser.show("not shown after a stop");
    assert.deepEqual(reload, {});
    await assert.rejects(browser.next("form"), /Cortaste la sonda desde la página\./);
    browser.finish("last");
    assert.deepEqual(
      [reload, stop],
      [
        { status: 200, html: "last" },
        { status: 200, html: "last" },
      ],
    );
    assert.deepEqual(await visit(browser, "/"), { status: 200, html: "last" });
    assert.deepEqual(await visit(browser, "/", "key=k&action=cancel"), { status: 200, html: "last" });
  });

  test("a stop while a step waits rejects it at once; after the end a stop does nothing", async () => {
    const browser = createBrowser("k");
    const asked = browser.next("callback");
    browser.stop("Cortaste la sonda con Ctrl+C.");
    await assert.rejects(asked, /Ctrl\+C/);
    browser.finish("end");
    const other = createBrowser("k");
    other.finish("end");
    other.stop("late");
    assert.deepEqual(await visit(other, "/"), { status: 200, html: "end" });
  });
});
