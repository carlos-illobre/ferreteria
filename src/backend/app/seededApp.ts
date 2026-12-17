// Tests only (ADR-0046): testApp with the common invented data (db/seed/common), seeded at the test clock: Wednesday
// 16 Dec 2026, 12:00 in Argentina. A feature's fixtures add what its tests need on top.
import { seed } from "@backend/db/seed/common";
import { testApp, type TestApp } from "./testApp";

export const seededAt = "2026-12-16T15:00:00.000Z";

export const seededApp = async (): Promise<TestApp> => {
  const app = await testApp();
  await seed(app.db, new Date(seededAt));
  return app;
};
