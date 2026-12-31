// Avisos por permiso (ADR-0047 §9, RF-US-21): a short notice the server leaves for everyone who holds a permission,
// shown in one place of a screen until it is some days old.
import type { InferOutput } from "valibot";
import type { noticeKinds } from "./noticeKinds";

// Where a notice shows, each screen sending only its own: above «Quién puede entrar» in Usuarios; above the
// activity kept, in Parámetros (RF-AU-15); at the top of «Copias de seguridad» (ADR-0048 §11.10); in the secrets
// screen, beside the keys on the computer and on top on the phone (ADR-0049 §3.4); above the photos for the AI test in
// Administración (RF-GE-10, ADR-0052 §2).
export type NoticePlace = "users" | "activity" | "backups" | "secrets" | "aiExamples";

export type NoticeKind = keyof typeof noticeKinds;

// The plain-text parameters a kind's text is built from (never an email).
export type NoticeParams<K extends NoticeKind> = InferOutput<(typeof noticeKinds)[K]["params"]>;

// A notice as a screen shows it.
export interface PermissionNotice {
  id: string;
  place: NoticePlace;
  text: string;
  // «Hoy, 09:12».
  when: string;
}
