// The notices of the retention (RF-CF-13, ADR-0048 §7 and §11.6), through Avisos por permiso, for everyone who holds
// backups.view: an annual copy deleted within the notice days of the settings, told once, looked for on every
// scheduled copy (also the ones skipped for having no changes); and each new monthly or annual copy, to copy by hand
// to resguardo-<ambiente>/.
import type { BackupSettingValues } from "@shared/backup/backupSettings";
import type { BackupCopyKind } from "@shared/backup/types";
import { shopTime } from "@shared/shopHours/shopTime";
import { openNotice } from "@backend/app/openNotice";
import type { CopyRun } from "./copyRun";
import { connectedSlots } from "./drives";
import { eachCopy, keptCopies } from "./keptCopies";
import { annualUntil } from "./retention";

const dayMs = 86_400_000;

export const noticeAnnualSoon = async (run: CopyRun, settings: BackupSettingValues): Promise<void> => {
  const now = run.clock();
  const connected = await connectedSlots(run.filesDir);
  const kept = (await keptCopies(run.db)).filter(({ slot }) => connected.includes(slot));
  const annuals = eachCopy(kept).filter(
    ({ kind, deletionNoticeAt }) => kind === "anual" && deletionNoticeAt === null,
  );
  for (const copy of annuals) {
    const days = Math.ceil((Date.parse(annualUntil(copy, settings)) - now.getTime()) / dayMs);
    if (days > settings.backupAnnualNoticeDays) continue;
    const year = Number(shopTime.dayOf(new Date(copy.startedAt)).slice(0, 4));
    await openNotice(run.db, { kind: "backupAnnualSoon", params: { year, days: Math.max(days, 0) }, now });
    await run.db
      .updateTable("backup_run")
      .set({ deletion_notice_at: now.toISOString() })
      .where("id", "=", copy.id)
      .execute();
  }
};

export const noticeSafekeep = async (run: CopyRun, kind: BackupCopyKind): Promise<void> => {
  if (kind !== "mensual" && kind !== "anual") return;
  const params = { kind, environment: run.target.environment };
  await openNotice(run.db, { kind: "backupSafekeep", params, now: run.clock() });
};
