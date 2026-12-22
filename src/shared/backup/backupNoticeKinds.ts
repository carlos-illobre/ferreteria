// Avisos por permiso of Copias de seguridad (ADR-0048 §11.10, ADR-0047 §9, ADR-0056 §2): the kinds of notice this
// area leaves, shown at the place «backups», joined with the other areas' in @shared/notices/noticeKinds. Their
// parameters are plain text, never an email.
import type { NoticeKinds } from "@modules/notices/shared/types";

export const backupNoticeKinds = {} satisfies NoticeKinds;
