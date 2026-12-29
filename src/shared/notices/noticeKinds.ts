// Avisos por permiso (ADR-0047 §9, ADR-0056 §2): every kind of notice, one group per area, joined by explicit
// import so each kind keeps the type of its parameters. A repeated id, or an empty permission or place, fails at
// start. A new area adds its group here with one line.
import { buildNoticeKinds } from "@modules/notices/shared/buildNoticeKinds";
import { auditNoticeKinds } from "@shared/audit/auditNoticeKinds";
import { backupNoticeKinds } from "@shared/backup/backupNoticeKinds";
import { mailNoticeKinds } from "@shared/mail/mailNoticeKinds";
import { readingNoticeKinds } from "@shared/reading/readingNoticeKinds";
import { roleNoticeKinds } from "@shared/roles/roleNoticeKinds";
import { secretNoticeKinds } from "@shared/secrets/secretNoticeKinds";

export const noticeKinds = buildNoticeKinds(
  roleNoticeKinds,
  backupNoticeKinds,
  secretNoticeKinds,
  mailNoticeKinds,
  readingNoticeKinds,
  auditNoticeKinds,
);
