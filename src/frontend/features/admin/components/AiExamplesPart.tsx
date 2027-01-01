// RF-GE-10 ADR-0052 §2 CU-02: the photos for the AI test in Administración (P-16), only with «Parámetros» and while
// there are any (the server sends them with the parameters): their notice on top, a card with how many of each kind,
// and every photo with what was confirmed for it at the side (computer) or as a page (phone), to check they say the
// same before the test.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { PermissionNotices } from "@domain/PermissionNotices/PermissionNotices";
import { useAdmin } from "../useAdmin";
import { AiExamplesCard } from "./AiExamplesCard";
import { AiExamplesDrawer } from "./AiExamplesDrawer";

export const AiExamplesPart = (): JSX.Element | null => {
  const { aiExamples: kept, notices, deleteExamples } = useAdmin();
  const aiExamples = kept.value;
  const [isOpen, setIsOpen] = useState(false);
  if (!aiExamples.length) return null;
  return (
    <>
      <PermissionNotices notices={notices} place="aiExamples" />
      <AiExamplesCard groups={aiExamples} onOpen={() => setIsOpen(true)} />
      {isOpen && (
        <AiExamplesDrawer
          groups={aiExamples}
          notices={notices}
          onClose={() => setIsOpen(false)}
          onDelete={() => void deleteExamples()}
        />
      )}
    </>
  );
};
