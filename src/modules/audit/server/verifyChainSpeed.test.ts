// How long «Revisar el registro» takes (RF-AU-21, ADR-0050 §6 and §10): ten years of about 33,000 entries each must
// be checked in under 10 s on the server (RNF-24: one core of an ARM64 Ampere A1 does the walk). The machine that runs
// the test stands in for it. The walk does the same work per entry, a page of 1000 at a time, so the test checks a
// sample of whole pages (each entry with one change and one target like a sale) and projects its cost per entry to
// the 330,000 entries of ten years. The cost is the CPU time of this thread only, the one that walks: the process's
// CPU time also counts what its other threads do meanwhile (garbage collection, coverage), and the time on the clock
// counts the waits for a free core, both stretched by whatever else runs on a shared runner. The time is measured
// here, not fixed: after a warm-up walk, the fastest of five, as the thread may still lose some speed to a neighbour
// sharing its core.
import Sqlite from "better-sqlite3";
import { SqliteDialect } from "kysely";
import { describe, expect, it } from "vitest";
import { auditTestHost } from "./auditFixtures";
import { chainHash } from "./chainHash";
import { verifyChain } from "./verifyChain";

const entriesPerYear = 33_000;
const years = 10;
const sample = 5 * 1000;
const start = "0".repeat(64);

// The sample's chain written straight to the file, as sealEntry would link it, so the seed is quick.
const seedChain = (file: Sqlite.Database): void => {
  const entry = file.prepare(
    "insert into audit_entry values (@id, @seq, @at, @user_id, @session_ref, @device, @ip, @route, @type, @type_group, @device_at, @reasons, @outcome, @outcome_code, @summary, @prev_hash, @hash)",
  );
  const change = file.prepare(
    "insert into audit_change values (@entry_id, @position, @table_name, @record_key, @kind, @fields)",
  );
  const target = file.prepare("insert into audit_target values (@entry_id, @kind, @target_id, @name_then)");
  const reasons = JSON.stringify([
    {
      permission: "sales.sell",
      name: "Vender",
      grantedBy: [{ roleId: "r1", roleName: "Caja" }],
      confirmation: null,
    },
  ]);
  let prev = start;
  file.transaction(() => {
    for (let seq = 1; seq <= sample; seq++) {
      const id = `entry-${seq}`;
      const row = {
        id,
        seq,
        at: new Date(Date.UTC(2026, 0, 1) + seq * 60_000).toISOString(),
        user_id: "user-1",
        session_ref: "session-ref-1",
        device: "phone",
        ip: "addr-1",
        route: "POST /api/sales/sell",
        type: "sales.sold",
        type_group: "Caja",
        device_at: null,
        reasons,
        outcome: "done",
        outcome_code: null,
        summary: JSON.stringify({ counts: { lines: 3 } }),
        prev_hash: prev,
      };
      const changes = [
        {
          entry_id: id,
          position: 0,
          table_name: "sale",
          record_key: JSON.stringify({ id: `sale-${seq}` }),
          kind: "insert",
          fields: JSON.stringify({ total: [null, 152_500], customer_id: [null, "c1"] }),
        },
      ];
      const targets = [{ entry_id: id, kind: "sale", target_id: `sale-${seq}`, name_then: `Venta ${seq}` }];
      const hash = chainHash({ entry: row, changes, targets });
      entry.run({ ...row, hash });
      change.run(changes[0]);
      target.run(targets[0]);
      prev = hash;
    }
    file.prepare("update audit_head set seq = ?, hash = ?").run(sample, prev);
  })();
};

describe("verifyChain, a sample projected to ten years", () => {
  it(
    "RF-AU-21: ten years of 33,000 entries, projected from the cost per entry of a sample, are checked in under 10 s",
    { timeout: 60_000 },
    async () => {
      const file = new Sqlite(":memory:");
      const { db } = await auditTestHost({ dialect: new SqliteDialect({ database: file }) });
      seedChain(file);
      expect(await verifyChain(db)).toMatchObject({ ok: true, checked: sample });
      const seconds: number[] = [];
      for (let run = 0; run < 5; run += 1) {
        const began = process.threadCpuUsage();
        const check = await verifyChain(db);
        const { user, system } = process.threadCpuUsage(began);
        expect(check).toMatchObject({ ok: true, checked: sample });
        seconds.push((user + system) / 1_000_000);
      }
      const perEntry = Math.min(...seconds) / sample;
      expect(perEntry * entriesPerYear * years).toBeLessThan(10);
    },
  );
});
