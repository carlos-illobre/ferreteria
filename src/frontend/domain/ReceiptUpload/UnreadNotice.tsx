// CU-18 RF-GE-10 RNF-31
import type { JSX } from "preact";
import { Notice } from "@modules/ui-kit/client/ui/index";
import { aiSpend } from "./aiSpend";

export interface UnreadNoticeProps {
  class?: string | undefined;
}

// While no AI is chosen the photos are not read: the form is typed by hand looking at the photo. Nothing otherwise.
export const UnreadNotice = ({ class: className }: UnreadNoticeProps): JSX.Element | null =>
  aiSpend.value === "notChosen" ? (
    <Notice tone="info" icon="pencil" isInline class={className}>
      Las fotos todavía no se leen solas: cargá los datos mirando la foto.
    </Notice>
  ) : null;
