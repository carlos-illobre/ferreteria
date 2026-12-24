// P-21 RF-AU-19: an entry on the phone: the side card of the computer, in a page pushed from the side.
import type { JSX } from "preact";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { Card, Page } from "@modules/ui-kit/client/ui/index";
import { useActivity } from "../useActivity";
import { getActivityEntry } from "../api";
import { EntryBody } from "./EntryBody";

export const ActivityPage = (): JSX.Element | null => {
  const store = useActivity();
  const id = store.pageId.value;
  const entry = useLoaded(async () => (id ? getActivityEntry(id) : null), [id]);
  if (!entry || entry.id !== id) return null;
  return (
    <Page title="Qué se hizo" back="Actividad" isStaggered onClose={() => (store.pageId.value = null)}>
      <Card>
        <EntryBody entry={entry} />
      </Card>
    </Page>
  );
};
