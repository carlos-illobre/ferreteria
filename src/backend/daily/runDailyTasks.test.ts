// ADR-0037: the daily tasks run once per business day, with its first request and after answering it; no timer.
import { Hono } from "hono";
import { describe, expect, it, vi } from "vitest";
import type { AppEnv } from "@backend/app/appEnv";
import { storedFailures } from "@backend/app/failuresFixtures";
import { testApp } from "@backend/app/testApp";
import { runDailyTasks, type DailyTask, type DailyTasks } from "./runDailyTasks";

const wednesday = "2026-12-16T15:00:00.000Z";

// A server with the runner and made-up tasks on the harness database and clock.
const serverWith = async (task: DailyTask, others: DailyTasks = {}) => {
  const harness = await testApp();
  let now = wednesday;
  const instance = (): Hono<AppEnv> =>
    new Hono<AppEnv>()
      .use(async (c, next) => {
        c.set("db", harness.db);
        c.set("clock", () => new Date(now));
        await next();
      })
      .use(runDailyTasks({ "./probe.ts": { dailyTask: task }, ...others }))
      .get("/screen", (c) => c.text("ok"));
  return { db: harness.db, instance, setNow: (instant: string) => (now = instant) };
};

describe("runDailyTasks", () => {
  it("ADR-0037 §1: the first request of the day runs the tasks, after answering; the others of the day don't", async () => {
    const days: string[] = [];
    const { instance } = await serverWith(async ({ clock }) => void days.push(clock().toISOString()));
    const app = instance();
    expect((await app.request("/screen")).status).toBe(200);
    await app.request("/screen");
    await vi.waitFor(() => expect(days).toEqual([wednesday]));
  });

  it("ADR-0037 §1: the next business day (Argentina) runs them again", async () => {
    let runs = 0;
    const { db, instance, setNow } = await serverWith(async () => void (runs += 1));
    const app = instance();
    await app.request("/screen");
    // 23:30 in Argentina is still Wednesday; 00:30 is Thursday.
    setNow("2026-12-17T02:30:00.000Z");
    await app.request("/screen");
    setNow("2026-12-17T03:30:00.000Z");
    await app.request("/screen");
    await vi.waitFor(() => expect(runs).toBe(2));
    expect(await db.selectFrom("daily_run").select("day").orderBy("day").execute()).toEqual([
      { day: "2026-12-16" },
      { day: "2026-12-17" },
    ]);
  });

  it("ADR-0037 §1: with two instances they run once a day", async () => {
    let runs = 0;
    const { db, instance } = await serverWith(async () => void (runs += 1));
    await instance().request("/screen");
    await vi.waitFor(() => expect(runs).toBe(1));
    await instance().request("/screen");
    await vi.waitFor(async () =>
      expect(await db.selectFrom("daily_run").select("day").execute()).toEqual([{ day: "2026-12-16" }]),
    );
    expect(runs).toBe(1);
  });

  it("ADR-0037 §3: a failed task is logged, goes to Anomalías (RF-AN-05) and runs again with the next request", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    let runs = 0;
    const { db, instance } = await serverWith(async () => {
      runs += 1;
      if (runs === 1) throw new Error("database locked");
    });
    const app = instance();
    await app.request("/screen");
    await vi.waitFor(() => expect(error).toHaveBeenCalledOnce());
    await vi.waitFor(async () => {
      await app.request("/screen");
      expect(runs).toBe(2);
    });
    expect(await storedFailures({ db })).toMatchObject([
      {
        ...{ type: "serverError", user_id: null, occurrences: 1 },
        data: { where: "tarea del día: probe", message: "database locked", status: 0 },
      },
    ]);
    error.mockRestore();
  });

  it("S5 SRV-6: one that fails does not hold the others back, and only it runs again", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const ran: string[] = [];
    const failing: DailyTask = async () => {
      ran.push("probe");
      if (ran.length < 4) throw new Error("invented");
    };
    const other = { dailyTask: async () => void ran.push("other") };
    const { instance } = await serverWith(failing, { "./other.ts": other });
    const app = instance();
    await vi.waitFor(async () => {
      await app.request("/screen");
      expect(ran).toEqual(["probe", "other", "probe", "probe"]);
    });
    await app.request("/screen");
    expect(ran).toHaveLength(4);
    error.mockRestore();
  });

  it("S5 SRV-6: a day that could not be released is not given up: its failed task runs again", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    let runs = 0;
    const { db, instance } = await serverWith(async () => {
      runs += 1;
      if (runs === 1) throw new Error("database locked");
    });
    const release = vi.spyOn(db, "deleteFrom").mockImplementationOnce(() => {
      throw new Error("database locked");
    });
    const app = instance();
    await app.request("/screen");
    await vi.waitFor(() => expect(release).toHaveBeenCalledOnce());
    await vi.waitFor(async () => {
      await app.request("/screen");
      expect(runs).toBe(2);
    });
    expect(await db.selectFrom("daily_run").select("day").execute()).toEqual([{ day: "2026-12-16" }]);
    error.mockRestore();
  });

  it("RF-AN-05 ADR-0052 §4: with the database broken, only the service's log remains and the server goes on", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    const { instance } = await serverWith(async ({ db }) => {
      await db.destroy();
      throw new Error("disk full");
    });
    const app = instance();
    expect((await app.request("/screen")).status).toBe(200);
    // The task's failure and the day that could not be released.
    await vi.waitFor(() => expect(error).toHaveBeenCalledTimes(2));
    error.mockRestore();
  });

  it("ADR-0037 §1: the server runs them with the first signed-in request", async () => {
    const { db, request } = await testApp();
    await request("/api/nothing");
    await vi.waitFor(async () =>
      expect(await db.selectFrom("daily_run").select("day").execute()).toEqual([{ day: "2026-12-16" }]),
    );
  });
});
