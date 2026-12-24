// P-21 RF-AU-19: the entry open beside the list on the computer; a new one pops in.
import type { JSX } from "preact";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { Card, Empty } from "@modules/ui-kit/client/ui/index";
import { useActivity } from "../useActivity";
import { getActivityEntry } from "../api";
import { EntryBody } from "./EntryBody";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./AuditDesktop.module.css";

const NoneOpen = (): JSX.Element => (
  <Card tag="aside" isScroll isPop>
    <Empty icon="scroll-text" class={styles.empty}>
      <div class={text.quiet}>
        Elegí una entrada de la lista para ver quién, qué, cuándo, dónde y por qué.
      </div>
    </Empty>
  </Card>
);

// Asked for when it opens: the list carries only what it shows.
const Opened = ({ id }: { id: string }): JSX.Element => {
  const entry = useLoaded(() => getActivityEntry(id), [id]);
  const isShown = entry?.id === id;
  return (
    <Card key={isShown ? id : "loading"} tag="aside" isScroll isPop>
      {entry && isShown && <EntryBody entry={entry} />}
    </Card>
  );
};

export const ActivitySide = (): JSX.Element => {
  const opened = useActivity().opened.value;
  return opened ? <Opened id={opened.id} /> : <NoneOpen />;
};
