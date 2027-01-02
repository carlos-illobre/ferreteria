// RF-GE-10, ADR-0034 §1: where the photo of an example for the AI test lives: a folder of its own inside the files
// folder, which neither the daily sweep of unused images (it reads only the folder's own files) nor /api/files
// (only names saveFile gives) reach; only routes.ts serves them, to whoever checks them in Administración.
import { join } from "node:path";
import { deleteFile } from "@backend/app/deleteFile";

export const examplesDir = (filesDir: string): string => join(filesDir, "ai-examples");

export const examplePhoto = (filesDir: string, id: string): string =>
  join(examplesDir(filesDir), `${id}.webp`);

export const deleteExamplePhoto = (filesDir: string, id: string): Promise<void> =>
  deleteFile(filesDir, `ai-examples/${id}.webp`);
