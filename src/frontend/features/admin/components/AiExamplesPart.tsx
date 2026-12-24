// RF-GE-10 ADR-0052 §2 CU-02: the photos for the AI test in Administración (P-16), only with «Parámetros» and while
// there are any: their notice on top, a card with how many of each kind, and every photo with what was confirmed for
// it at the side (computer) or as a page (phone), to check they say the same before the test.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { canDo } from "@domain/Access/canDo";
import { PermissionNotices } from "@domain/PermissionNotices/PermissionNotices";
import { getAiExamples } from "../aiExamplesApi";
import { AiExamplesCard } from "./AiExamplesCard";
import { AiExamplesDrawer } from "./AiExamplesDrawer";

const Loaded = (): JSX.Element | null => {
  const data = useLoaded(getAiExamples);
  const [isOpen, setIsOpen] = useState(false);
  if (!data?.groups.length) return null;
  return (
    <>
      <PermissionNotices notices={data.notices} place="aiExamples" />
      <AiExamplesCard groups={data.groups} onOpen={() => setIsOpen(true)} />
      {isOpen && <AiExamplesDrawer data={data} onClose={() => setIsOpen(false)} />}
    </>
  );
};

export const AiExamplesPart = (): JSX.Element | null => (canDo("params.edit") ? <Loaded /> : null);
