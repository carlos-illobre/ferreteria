// CU-25 RF-VE-09: under how the cash was closed, what arrived after it: its count could not expect it.
import type { JSX } from "preact";
import { Notice } from "@modules/ui-kit/client/ui/index";
import { lateText } from "../lateText";
import { useSales } from "../useSales";

// Each amount keeps «$» and the number together.
export const LateNotice = (): JSX.Element | null => {
  const { close, uncounted } = useSales().day.value;
  const late = (close ?? uncounted)?.late;
  return late ? (
    <Notice tone="info" icon="info" iconSize="m" isInline>
      {lateText(late).replaceAll("$ ", "$\u00a0")}
    </Notice>
  ) : null;
};
