// RF-GE-10, ADR-0034 §1, ADR-0026 §1: with no provider chosen the photo is not read: it is kept, already shrunk on
// the device as every photo, in the examples' folder until the screen confirms what was typed by hand (keepExample)
// or leaves without confirming (dropExample). Its id is the reading's, so the screens go on as with a read photo.
import { copyFile, mkdir } from "node:fs/promises";
import { join } from "node:path";
import type { Context } from "hono";
import type { AppEnv } from "@backend/app/appEnv";
import { deleteUnusedImages } from "@backend/app/deleteUnusedImages";
import { newId } from "@backend/app/newId";
import { saveFile } from "@backend/app/saveFile";
import type { DocumentKind } from "@shared/reading/types";
import { examplePhoto, examplesDir } from "./examplePhoto";

export const waitForExample = async (c: Context<AppEnv>, kind: DocumentKind): Promise<string> => {
  const { db, filesDir } = c.var;
  const name = await saveFile(c, ["webp"]);
  const now = c.var.clock();
  const id = newId(now);
  await mkdir(examplesDir(filesDir), { recursive: true });
  await copyFile(join(filesDir, name), examplePhoto(filesDir, id));
  await deleteUnusedImages(db, filesDir, [name.replace(/\.webp$/, "")]);
  await db
    .insertInto("ai_example")
    .values({ id, kind, answer: null, created_at: now.toISOString() })
    .execute();
  return id;
};
