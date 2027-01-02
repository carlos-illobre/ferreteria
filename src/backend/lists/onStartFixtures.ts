// Tests only: GitHub with the issue of a parser asked for, and the application started again the next day (RF-LP-04).
import { vi, type Mock } from "vitest";
import type { ListsData } from "@shared/lists/types";
import { onStart } from "./onStart";
import type { ListsApp } from "./testLists";

// GitHub answers the issue's state, then the comment.
export const github = (state: string, commentStatus = 201): Mock<typeof fetch> => {
  const fetcher = vi.fn<typeof fetch>(async (_, init) =>
    init?.method === "POST"
      ? new Response("{}", { status: commentStatus })
      : new Response(JSON.stringify({ state }), { status: 200 }),
  );
  vi.stubGlobal("fetch", fetcher);
  vi.stubEnv("GITHUB_ISSUES_TOKEN", "made-up-token");
  vi.stubEnv("BACKUP_ENVIRONMENT", "produccion");
  return fetcher;
};

// The deploy, the next day: the start, then what it left for once the server listens.
export const started = async (app: ListsApp): Promise<ListsData> => {
  const next = "2026-12-17T15:00:00.000Z";
  app.setNow(next);
  await onStart({ db: app.db, filesDir: app.filesDir, clock: () => new Date(next) }).then((later) => later());
  return (await app.request("/api/lists/lists")).json() as Promise<ListsData>;
};
