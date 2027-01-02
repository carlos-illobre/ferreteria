// RF-LP-23 ADR-0059 §3: the last file read to be seen is kept some minutes; one that fails is not.
import { writeFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, expect, it, vi } from "vitest";
import { tempFolder } from "@backend/app/tempFolder";
import * as view from "@backend/app/sheetView";
import { sheetTabs } from "./sheetTabs";

afterEach(() => {
  vi.useRealTimers();
  vi.restoreAllMocks();
});

const folder = tempFolder();
const fileOf = (name: string) => {
  writeFileSync(join(folder, `${name}.csv`), "a,1");
  return { file_hash: name, file_kind: "csv" as const };
};

it("ADR-0059 §3: it is read again after a while, after another one, and after it failed", async () => {
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
  const read = vi.spyOn(view, "sheetView").mockResolvedValue([]);
  const [one, other] = [fileOf("uno"), fileOf("dos")];
  await sheetTabs(folder, one);
  await sheetTabs(folder, one);
  expect(read).toHaveBeenCalledTimes(1);
  vi.advanceTimersByTime(11 * 60_000);
  await sheetTabs(folder, one);
  expect(read).toHaveBeenCalledTimes(2);
  await sheetTabs(folder, other);
  await sheetTabs(folder, one);
  expect(read).toHaveBeenCalledTimes(4);
  // It fails once another one was asked for: that one stays.
  read.mockRejectedValueOnce(new Error("No."));
  const failing = sheetTabs(folder, other);
  const next = sheetTabs(folder, one);
  await expect(failing).rejects.toThrow("No.");
  await next;
  await sheetTabs(folder, one);
  await sheetTabs(folder, other);
  expect(read).toHaveBeenCalledTimes(7);
});
