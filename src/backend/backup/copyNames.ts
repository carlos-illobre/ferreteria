// The names of the copies' files in a Google Drive (ADR-0048 §2 capa 4, §18): <app>-<ambiente>-<AAAA-MM-DD>T<HHMM>Z-<tipo>, then .db.gz, a full
// one; .inc.gz, an incremental one; and .json, what each says of itself. Whoever restores sees every one as a .db.gz
// (wholeCopy), and a version of before this one does not see the .inc.gz, which it could not read.
import type { BackupCopyKind } from "@shared/backup/types";
import type { CopyTarget } from "./copyTarget";

const kinds = "frecuente|diaria|semanal|mensual|anual|manual";

export interface NamedCopy {
  startedAt: string;
  kind: BackupCopyKind;
}

// Of this target only.
export const copyNameOf = (target: CopyTarget, name: string): NamedCopy | null => {
  const prefix = `${target.app}-${target.environment}-`;
  const rest = name.startsWith(prefix) ? name.slice(prefix.length) : "";
  const found = new RegExp(`^(\\d{4}-\\d{2}-\\d{2})T(\\d{2})(\\d{2})Z-(${kinds})\\.(?:db|inc)\\.gz$`).exec(
    rest,
  );
  if (!found) return null;
  const [, day, hour, minute, kind] = found as unknown as [string, string, string, string, BackupCopyKind];
  return { startedAt: `${day}T${hour}:${minute}:00.000Z`, kind };
};

export const isIncremental = (name: string): boolean => name.endsWith(".inc.gz");

// The name whoever restores it uses.
export const wholeNameOf = (name: string): string => name.replace(/\.inc\.gz$/, ".db.gz");

export const manifestNameOf = (name: string): string => name.replace(/\.(?:db|inc)\.gz$/, ".json");
