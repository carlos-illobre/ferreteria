// P-21 CU-21 RF-AU-19: the phone: the result across, «Filtros» (in a sheet) with how many are set, the list; an
// entry opens in its page.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { Button, Stack } from "@modules/ui-kit/client/ui/index";
import { PermissionNotices } from "@domain/PermissionNotices/PermissionNotices";
import { useActivity } from "../useActivity";
import { ActivityList } from "./ActivityList";
import { ActivityPage } from "./ActivityPage";
import { FilterSheet } from "./FilterSheet";
import { OutcomeFilter } from "./OutcomeFilter";
import styles from "./AuditPhone.module.css";

const FiltersButton = (): JSX.Element => {
  const store = useActivity();
  const [isOpen, setIsOpen] = useState(false);
  const count = store.setCount.value;
  return (
    <div class={styles.row}>
      <Button variant="soft" icon="filter" class={styles.filters} onClick={() => setIsOpen(true)}>
        {count ? `Filtros (${count})` : "Filtros"}
      </Button>
      {count > 0 && (
        <Button variant="plain" icon="x" onClick={() => void store.clearFilters()}>
          Quitar
        </Button>
      )}
      {isOpen && <FilterSheet onClose={() => setIsOpen(false)} />}
    </div>
  );
};

export const AuditPhone = (): JSX.Element => (
  <Stack>
    <PermissionNotices notices={useActivity().notices} place="activity" />
    <OutcomeFilter isBlock />
    <FiltersButton />
    <ActivityList />
    <ActivityPage />
  </Stack>
);
