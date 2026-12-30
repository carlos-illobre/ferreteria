// CU-24 RF-TE-26 (P-25): the actions of the open screen, each with its key.
import type { JSX } from "preact";
import { Card, Empty, MoreBelow } from "@modules/ui-kit/client/ui/index";
import { useShortcuts } from "../useShortcuts";
import { ActionRow } from "./ActionRow";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./ShortcutsLayout.module.css";

export const PlaceCard = (): JSX.Element => {
  const place = useShortcuts().opened.value;
  if (!place)
    return (
      <Card isFill>
        <Empty icon="search-x" title="No hay ningún atajo así">
          <p class={text.quiet}>Probá con otra palabra o con una tecla, por ejemplo «Alt + P».</p>
        </Empty>
      </Card>
    );
  return (
    <Card title={place.name} isFill>
      <>
        <ul class={styles.actions}>
          {place.actions.map((action) => (
            <ActionRow key={action.id} action={action} />
          ))}
        </ul>

        <MoreBelow />
      </>{" "}
    </Card>
  );
};
