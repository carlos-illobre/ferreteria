// Tests only (P-23, ADR-0049 §3): a test app whose person holds secrets.manage, confirmed who acts a moment ago
// (RF-US-29) and is named «Usuario de prueba», with the requests' repository saved; an invented GitHub that answers the
// test of a token; and what everyone with secrets.manage reads on top of the screen. Tokens are invented.
import type { Kysely } from "kysely";
import { vi, type Mock } from "vitest";
import { confirmedNow } from "@backend/app/confirmFixtures";
import { saveIssuesRepo } from "@backend/app/issuesRepoFixtures";
import { noticesOf } from "@backend/app/noticesOf";
import { postJson } from "@backend/app/postJson";
import { readSecret, secretsDirOf } from "@backend/app/secretFiles";
import { testApp, type TestApp } from "@backend/app/testApp";
import type { Database } from "@backend/db/schema";

export const madeUpToken = "github_pat_inventado1234";

export const secretsApp = async (): Promise<TestApp> => {
  const app = await testApp();
  await confirmedNow(app);
  await app.db.updateTable("authorized_user").set({ name: "Usuario de prueba" }).execute();
  await saveIssuesRepo(app.db);
  return app;
};

export interface GithubAnswers {
  // GET of the repository, and whether its issues are on.
  repository?: number;
  hasIssues?: boolean;
  // POST of an issue without a title: 422 naming the missing title once the token may write.
  write?: number;
  writeBody?: string;
  // The headers of every answer (GitHub's rate limit).
  headers?: Record<string, string>;
}

const missingTitle = JSON.stringify({
  message: "Validation Failed",
  errors: [{ resource: "Issue", code: "missing_field", field: "title" }],
});

export const fakeGithub = (answers: GithubAnswers = {}): Mock<typeof fetch> => {
  const { repository, hasIssues, write, writeBody, headers } = {
    repository: 200,
    hasIssues: true,
    write: 422,
    writeBody: missingTitle,
    headers: {},
    ...answers,
  };
  const fetcher = vi.fn<typeof fetch>(async (_, init) =>
    init?.method === "POST"
      ? new Response(writeBody, { status: write, headers })
      : new Response(JSON.stringify({ has_issues: hasIssues }), { status: repository, headers }),
  );
  vi.stubGlobal("fetch", fetcher);
  return fetcher;
};

export const saveToken = (
  app: TestApp,
  value = madeUpToken,
  headers?: Record<string, string>,
): Promise<Response> =>
  app.request("/api/secrets/save", postJson({ secret: "githubIssuesToken", value }, headers));

export const deleteToken = (app: TestApp): Promise<Response> =>
  app.request("/api/secrets/delete", postJson({ secret: "githubIssuesToken" }));

export const savedToken = ({ filesDir }: TestApp): Promise<string | undefined> =>
  readSecret(secretsDirOf(filesDir), "github-issues-token", {});

export const secretNotices = async (db: Kysely<Database>): Promise<string[]> => {
  const now = new Date("2026-12-16T15:00:00Z");
  const notices = await noticesOf(db, { permissions: new Set(["secrets.manage"]), now, places: ["secrets"] });
  return notices.map(({ text }) => text);
};
