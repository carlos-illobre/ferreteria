// Tests of tools/ci/url-dependencies.mjs (ADR-0043 §7) with node:test and a fake advisory database: only the
// dependencies installed from an address are asked about, with their installed version, and every advisory or a
// failed answer counts. Run: node --test tools/ci/url-dependencies.test.mjs (pnpm checks).
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { describe, test } from "node:test";
import { advisoriesOf, urlDependencies } from "./url-dependencies.mjs";

const manifest = {
  dependencies: {
    hono: "5.0.3",
    xlsx: "https://cdn.example.com/xlsx-0.20.3.tgz",
    other: "http://example.com/o.tgz",
  },
  devDependencies: { tool: "https://example.com/tool.tgz" },
};
const versions = { xlsx: "0.20.3", other: "1.0.0" };

const database = (answer, status = 200) => {
  const asked = [];
  const post = async (url, init) => {
    asked.push({ url, query: JSON.parse(init.body) });
    return { ok: status === 200, status, json: async () => answer };
  };
  return { asked, post };
};

describe("urlDependencies", () => {
  test("only production dependencies whose spec is an address, with the installed version", () => {
    assert.deepEqual(
      urlDependencies(manifest, (name) => versions[name]),
      [
        { name: "xlsx", version: "0.20.3" },
        { name: "other", version: "1.0.0" },
      ],
    );
  });

  test("this project's manifest has SheetJS among them", () => {
    const own = JSON.parse(readFileSync(new URL("../../package.json", import.meta.url), "utf8"));
    assert.deepEqual(
      urlDependencies(own, () => "x").map(({ name }) => name),
      ["xlsx"],
    );
  });
});

describe("advisoriesOf", () => {
  const dependencies = [{ name: "xlsx", version: "0.18.5" }];

  test("asks the npm registry's advisory database for each name and version", async () => {
    const { asked, post } = database({});
    assert.deepEqual(await advisoriesOf(dependencies, post), []);
    assert.deepEqual(asked, [
      { url: "https://registry.npmjs.org/-/npm/v1/security/advisories/bulk", query: { xlsx: ["0.18.5"] } },
    ]);
  });

  test("every advisory is a line", async () => {
    const { post } = database({
      xlsx: [
        { title: "Prototype Pollution", url: "https://example.com/a" },
        { title: "ReDoS", url: "https://example.com/b" },
      ],
    });
    assert.deepEqual(await advisoriesOf(dependencies, post), [
      "xlsx 0.18.5: Prototype Pollution (https://example.com/a)",
      "xlsx 0.18.5: ReDoS (https://example.com/b)",
    ]);
  });

  test("a failed answer fails; nothing to ask asks nothing", async () => {
    await assert.rejects(advisoriesOf(dependencies, database({}, 503).post), /503/);
    const { asked, post } = database({});
    assert.deepEqual(await advisoriesOf([], post), []);
    assert.equal(asked.length, 0);
  });
});
