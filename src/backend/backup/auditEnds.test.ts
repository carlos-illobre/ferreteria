// S4 SRV-5 (RF-AU-13, ADR-0050 §6 and §12): after each good copy, the ends of the activity's chain the last copies
// kept in Drive are compared with the database. A history rewritten and rehashed on the server opens «Registro
// cambiado por fuera de la aplicación»; a chain that only grew, a copy of another time line (restored since) or a
// .json that is not one opens nothing.
import { describe, expect, it } from "vitest";
import { sealEntry } from "@modules/audit/server/sealEntry";
import type { CopyBench } from "./copyFixtures";
import { copyBench } from "./copyFixtures";
import { closing } from "./retentionFixtures";

const seal = async (bench: CopyBench, ids: string[], at = "2026-12-16T12:00:00.000Z"): Promise<void> => {
  for (const id of ids) {
    const row = {
      id,
      at,
      user_id: "u1",
      session_ref: null,
      device: "phone",
      ip: null,
      route: "POST /api/sell/charge",
    };
    const what = { type: "sell.charged", type_group: "Vender", device_at: null, reasons: "[]" };
    await sealEntry(bench.db, {
      row: { ...row, ...what, outcome: "done", outcome_code: null, summary: null },
      changes: [],
      targets: [],
    });
  }
};

const broken = async (bench: CopyBench): Promise<unknown[]> =>
  (
    await bench.db
      .selectFrom("anomaly")
      .select(["type", "data"])
      .where("type", "=", "auditChainBroken")
      .execute()
  ).map(({ data }) => JSON.parse(String(data)));

describe("the ends the copies kept, against the database", () => {
  it("S4 SRV-5: a chain that only grew opens nothing", async () => {
    const bench = await copyBench();
    await seal(bench, ["a1", "a2"]);
    await closing(bench, 21);
    await seal(bench, ["a3"]);
    await closing(bench, 22);
    expect(await broken(bench)).toEqual([]);
  });

  it("S4 SRV-5: the entry a copy ended on, rewritten with another hash on the server, opens it", async () => {
    const bench = await copyBench();
    await seal(bench, ["a1", "a2"]);
    await closing(bench, 21);
    await bench.db
      .updateTable("audit_entry")
      .set({ hash: "e".repeat(64) })
      .where("id", "=", "a2")
      .execute();
    await closing(bench, 22);
    expect(await broken(bench)).toEqual([{ seq: 2, at: "2026-12-16T12:00:00.000Z" }]);
  });

  it("S4 SRV-5: an entry written after the copy was taken (a copy restored since) says nothing", async () => {
    const bench = await copyBench();
    await seal(bench, ["a1", "a2"]);
    await closing(bench, 21);
    await bench.db
      .updateTable("audit_entry")
      .set({ hash: "e".repeat(64), at: "2026-12-22T12:00:00.000Z" })
      .where("id", "=", "a2")
      .execute();
    await closing(bench, 22);
    expect(await broken(bench)).toEqual([]);
  });

  it("S4 SRV-5: an end ahead of the database's head, or a .json that is not one, says nothing", async () => {
    const bench = await copyBench();
    await seal(bench, ["a1", "a2"]);
    await closing(bench, 21);
    const json = [...bench.drive.files.values()].find(
      ({ name }) => name.endsWith(".json") && !name.startsWith("marca-"),
    );
    if (json)
      json.bytes = Buffer.from(
        '{"audit":{"seq":99,"hash":"' + "1".repeat(64) + '"},"createdAt":"2026-12-21T23:15:00.000Z"}',
      );
    await closing(bench, 22);
    if (json) json.bytes = Buffer.from("not json");
    await closing(bench, 23);
    if (json) json.bytes = Buffer.from('{"audit":{"seq":"2"}}');
    await closing(bench, 24);
    expect(await broken(bench)).toEqual([]);
  });
});
