// RNF-27, ADR-0026 §7, ADR-0037: once a day with its first request, the images uploaded more than a day ago that no
// row names (a photo or a capture uploaded and never saved) are deleted, so uploads nobody used do not fill the disk.
// A day, so an upload whose action has not arrived yet is kept; and only the day after another the tasks ran, so a clock
// gone ahead, or a restored copy, deletes none before its time (S4 SRV-15).
import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import { daysFollow } from "@backend/app/daysFollow";
import { deleteUnusedImages } from "@backend/app/deleteUnusedImages";
import type { DailyTask } from "./runDailyTasks";

const keptDays = 1;
const keptMs = keptDays * 24 * 60 * 60 * 1000;
const imageName = /^[0-9a-f]{64}\.webp$/;

export const dailyTask: DailyTask = async ({ db, clock, filesDir }) => {
  const now = clock();
  if ((await daysFollow(db, now, keptDays)) !== "close") return;
  const before = now.getTime() - keptMs;
  const images = (await readdir(filesDir)).filter((name) => imageName.test(name));
  const ages = await Promise.all(images.map(async (name) => (await stat(join(filesDir, name))).mtimeMs));
  const old = images.filter((_, at) => (ages[at] as number) < before).map((name) => name.slice(0, 64));
  await deleteUnusedImages(db, filesDir, old);
};
