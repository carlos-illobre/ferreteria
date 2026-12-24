// RF-GE-10 ADR-0052 §2: every photo for the AI test, by kind of document, each opening to its photo over what was
// confirmed for it; their notice on top. The photo loads only when it is opened.
import type { JSX } from "preact";
import { Disclosure, Drawer, Facts, GroupHead } from "@modules/ui-kit/client/ui/index";
import { PermissionNotices } from "@domain/PermissionNotices/PermissionNotices";
import type { PermissionNotice } from "@shared/notices/types";
import type { ExampleGroup } from "@shared/reading/types";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./AiExamplesDrawer.module.css";

const GroupPhotos = ({ group }: { group: ExampleGroup }): JSX.Element => (
  <section class={styles.section}>
    <GroupHead as="h3">{`${group.name} · ${group.examples.length}`}</GroupHead>
    <div class={styles.examples}>
      {group.examples.map((example) => (
        <Disclosure key={example.id} summary={example.title}>
          <div class={styles.example}>
            <img
              src={example.photo}
              alt={`La foto de ${example.title}`}
              loading="lazy"
              class={styles.photo}
            />
            <Facts rows={example.facts} />
          </div>
        </Disclosure>
      ))}
    </div>
  </section>
);

interface AiExamplesDrawerProps {
  groups: ExampleGroup[];
  notices: PermissionNotice[];
  onClose: () => void;
}

export const AiExamplesDrawer = (props: AiExamplesDrawerProps): JSX.Element => (
  <Drawer title="Fotos para la prueba de IA" back="Administración" onClose={props.onClose}>
    <div class={styles.sections}>
      <PermissionNotices notices={props.notices} place="aiExamples" />
      <p class={`${text.quiet} ${styles.note}`}>
        Abrí cada una y revisá que lo cargado diga lo mismo que la foto: con ellas se elige la IA que va a
        leer los documentos.
      </p>
      {props.groups.map((group) => (
        <GroupPhotos key={group.name} group={group} />
      ))}
    </div>
  </Drawer>
);
