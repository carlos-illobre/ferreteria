// RNF-27, ADR-0026 §7, ADR-0037: once a day with its first request, the images uploaded more than a day ago that no
// row names (a photo or a capture uploaded and never saved) are deleted, so uploads nobody used do not fill the disk.
// A day, so an upload whose action has not arrived yet is kept; by a date that has surely come (sureNow, RNF-33), so a
// clock gone ahead deletes none before its time.
import { readdir, stat } from "node:fs/promises";
import { join } from "node:path";
import { deleteUnusedImages } from "@backend/app/deleteUnusedImages";
import { sureNow } from "@backend/app/sureNow";
import type { DailyTask } from "./runDailyTasks";

const keptDays = 1;
const keptMs = keptDays * 24 * 60 * 60 * 1000;
const imageName = /^[0-9a-f]{64}\.webp$/;

export const dailyTask: DailyTask = async ({ db, clock, filesDir }) => {
  const sure = await sureNow(db, clock(), keptDays);
  if (!sure) return;
  const before = sure.getTime() - keptMs;
  const images = (await readdir(filesDir)).filter((name) => imageName.test(name));
  const ages = await Promise.all(images.map(async (name) => (await stat(join(filesDir, name))).mtimeMs));
  const old = images.filter((_, at) => (ages[at] as number) < before).map((name) => name.slice(0, 64));
  await deleteUnusedImages(db, filesDir, old);
};
