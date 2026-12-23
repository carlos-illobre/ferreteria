// The notices module's data, for the server and the screens alike (ADR-0056 §2 and §3, ADR-0047 §9): kinds are
// fixed in code, each with the permission one must hold to see it, its place, its plain-text parameters and its text.
import type * as v from "valibot";

// One kind as its area declares it. params: a valibot schema of plain text (never an email nor other personal
// data: everyone holding the permission sees it); text: what the screen shows, built from the parameters.
export interface NoticeKindDeclaration<
  P extends string = string,
  S extends v.GenericSchema = v.GenericSchema,
> {
  permission: string;
  place: P;
  params: S;
  text(params: v.InferOutput<S>): string;
}

// Every kind of the host, keyed by its id (built once with buildNoticeKinds).
export type NoticeKinds = Readonly<Record<string, NoticeKindDeclaration>>;

// The parameters a kind's text is built from, as its schema gives them.
export type NoticeParamsOf<Kinds extends NoticeKinds, K extends keyof Kinds> = v.InferOutput<
  Kinds[K]["params"]
>;

// Every place the host's kinds show at.
export type NoticePlaceOf<Kinds extends NoticeKinds> = Kinds[keyof Kinds]["place"];

// Who looks: the host answers with the permissions it already read for them.
export interface NoticeViewer {
  can(permission: string): boolean;
}

// A notice as the server sends it: the host turns createdAt (ISO text) into its own date text.
export interface ShownNotice<P extends string = string> {
  id: string;
  kind: string;
  place: P;
  text: string;
  createdAt: string;
}

// How many days a notice shows: the host's setting starts at initial and stays between min and max.
export interface NoticeDayBounds {
  initial: number;
  min: number;
  max: number;
}
