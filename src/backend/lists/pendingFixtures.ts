// Tests only: a sheet no parser reads yet, kept pending, for the start tasks (RF-LP-04, ADR-0025 §3).
import { saveIssuesRepo } from "@backend/app/issuesRepoFixtures";
import { listsApp, sheetOf, type ListsApp, type TestRow } from "./testLists";

const rows: TestRow[] = [
  ["B1", "Bulón 1/4", 10],
  ["B2", "Bulón 3/8", 20],
];

// A file no parser knows yet, kept pending; its parser asked when isAsked.
export const pendingApp = async (isAsked = false): Promise<ListsApp> => {
  const app = await listsApp();
  await saveIssuesRepo(app.db);
  await app.importSheet(sheetOf("bulonera", rows), { fileName: "Precios Bulonera.csv" });
  if (isAsked)
    await app.db
      .updateTable("supplier_sheet")
      .set({
        parser_requested_at: "2026-12-16T15:00:00.000Z",
        parser_request_state: "waiting",
        parser_issue_number: 7,
      })
      .execute();
  return app;
};
