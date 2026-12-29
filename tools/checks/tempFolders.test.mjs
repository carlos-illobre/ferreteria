// The check of the temporary folders, and that the tools' own helper deletes its folder when the process ends.
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import process from "node:process";
import { it } from "node:test";
import { makesOne } from "./tempFolders.mjs";

it("a test that makes one by itself is found; the helpers and what is not a call are not", () => {
  assert.equal(makesOne("src/backend/app/x.test.ts", 'mkdtempSync(join(tmpdir(), "x-"))'), true);
  assert.equal(makesOne("tests/e2e/x.ts", 'await mkdtemp("x-")'), true);
  assert.equal(makesOne("tools/tempFolder.ts", 'mkdtempSync("x-")'), false);
  assert.equal(makesOne("src/backend/app/x.test.ts", "tempFolder()"), false);
});

it("the folder of a tool is gone once its process ends", () => {
  const code = `
    import { existsSync, writeFileSync } from "node:fs";
    import { tempFolder } from "./tools/tempFolder.ts";
    const folder = tempFolder();
    writeFileSync(folder + "/file", "x");
    console.log(existsSync(folder) + " " + folder);`;
  const said = execFileSync(process.execPath, ["--input-type=module", "-e", code], { encoding: "utf8" });
  const [wasThere, folder] = said.trim().split(" ");
  assert.equal(wasThere, "true");
  assert.equal(existsSync(folder), false);
});
