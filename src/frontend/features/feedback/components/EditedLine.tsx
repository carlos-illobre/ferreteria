// CU-17 RF-EM-06
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { LinkButton } from "@modules/ui-kit/client/ui/index";
import type { ReportEdit } from "@shared/feedback/types";
import { reportLooks } from "../reportLooks";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./ReportHead.module.css";

// Who edited the report last and when; what it said when it was sent, if it changed, under a tap.
export const EditedLine = ({ edit }: { edit: ReportEdit }): JSX.Element => {
  const [isOpen, setIsOpen] = useState(false);
  const { who, when, original } = edit;
  return (
    <>
      <div class={`${text.quiet} ${styles.edited}`}>
        {`Editado por ${who} · ${when}`}
        {original && (
          <LinkButton onClick={() => setIsOpen(!isOpen)}>
            {isOpen ? "Ocultar el original" : "Ver el original"}
          </LinkButton>
        )}
      </div>
      {original && isOpen && (
        <blockquote class={styles.original}>
          <span class={text.quieter}>{reportLooks[original.kind].title}</span>
          <p class={styles.message}>{original.message}</p>
        </blockquote>
      )}
    </>
  );
};
