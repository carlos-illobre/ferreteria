// How long «Revisar el registro» takes (RF-AU-21, ADR-0050 §6 and §10): ten years of about 33,000 entries each must
// be checked in under 10 s. The test checks one year (33,000 entries, each with one change and one target like a
// sale, 33 pages of 1000) and measures the CPU time it uses, which other load on the machine barely changes. The
// walk does the same work per entry and per page, so ten years take ten times as long: that projection must stay
// under 10 s. The time is measured here, not fixed: the fastest of three walks after a warm-up one.
import Sqlite from "better-sqlite3";
import { SqliteDialect } from "kysely";
import { describe, expect, it } from "vitest";
import { auditTestHost } from "./auditFixtures";
import { chainHash } from "./chainHash";
import { verifyChain } from "./verifyChain";

const years = 10;
const entries = 33_000;
const start = "0".repeat(64);

// The chain written straight to the file, as sealEntry would link it, so the seed takes seconds.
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
    for (let seq = 1; seq <= entries; seq++) {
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
    file.prepare("update audit_head set seq = ?, hash = ?").run(entries, prev);
  })();
};

describe("verifyChain, one year projected to ten", () => {
  it(
    "RF-AU-21: one year checked, projected to ten (×10 CPU time), stays under 10 s",
    { timeout: 60_000 },
    async () => {
      const file = new Sqlite(":memory:");
      const { db } = await auditTestHost({ dialect: new SqliteDialect({ database: file }) });
      seedChain(file);
      // A first walk warms the code up, then the fastest of three counts: the process's CPU time also takes what
      // the test worker does alongside (garbage collection, other threads), which a busy runner stretches. The walk
      // only reads, so each one does the same work.
      expect(await verifyChain(db)).toMatchObject({ ok: true, checked: entries });
      const seconds: number[] = [];
      for (let run = 0; run < 3; run += 1) {
        const began = process.cpuUsage();
        const check = await verifyChain(db);
        const { user, system } = process.cpuUsage(began);
        expect(check).toMatchObject({ ok: true, checked: entries });
        seconds.push((user + system) / 1_000_000);
      }
      expect(Math.min(...seconds) * years).toBeLessThan(10);
    },
  );
});
