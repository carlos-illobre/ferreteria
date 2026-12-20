// Avisos por permiso (ADR-0047 §9, RF-US-21): a short notice the server leaves for everyone who holds a permission,
// shown at the top of an Administración screen until it is some days old.
import type { InferOutput } from "valibot";
import type { noticeKinds } from "./noticeKinds";

// Where a notice shows: above «Quién puede entrar», in Administración.
export type NoticePlace = "users";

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
