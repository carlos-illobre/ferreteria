// ADR-0067 §7: a sheet may be queued before anybody listens (writerQueue): the next start finds it.
import { expect, it } from "vitest";
import { queuedSheets } from "./queuedSheets";

it("ADR-0067 §7: without anybody listening, nothing happens", () => {
  expect(queuedSheets.onQueued({} as never)).toBeUndefined();
  expect(queuedSheets.onImporting({} as never)).toBeUndefined();
});
