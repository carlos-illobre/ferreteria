// Avisos por permiso of the reading of documents (RF-GE-10, ADR-0052 §2, ADR-0047 §9): the 20 photos for the AI test
// are in, for whoever holds params.edit to check them in Administración, at the place «aiExamples». Joined with the
// other areas' in @shared/notices/noticeKinds.
import * as v from "valibot";
import { declareNoticeKind } from "@modules/notices/shared/declareNoticeKind";
import type { NoticePlace } from "@shared/notices/types";

export const readingNoticeKinds = {
  aiExamples: declareNoticeKind({
    permission: "params.edit",
    place: "aiExamples" satisfies NoticePlace,
    params: v.object({}),
    text: () => "Ya están las fotos para la prueba de IA: revisá que lo cargado coincida con cada foto.",
  }),
};
