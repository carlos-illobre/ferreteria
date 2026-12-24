// CU-22 RF-PN-07 RF-PN-12: «Versiones»: the earlier ones, newest first, with when and who saved each; one opens to see
// it, and with «Cambiar procesos» «Volver a esta versión» saves it as a new one.
import type { JSX } from "preact";
import { useState } from "preact/hooks";
import { useLoaded } from "@modules/ui-kit/client/store/useLoaded";
import { Empty, List, ListItem, Overlay, Pill, Tile } from "@modules/ui-kit/client/ui/index";
import type { VersionRow } from "@shared/processes/types";
import { getVersion, listVersions } from "../api";
import { useProcesses } from "../useProcesses";
import { LazyCanvas } from "./LazyCanvas";
import { VersionsFoot } from "./VersionsFoot";
import text from "@modules/ui-kit/client/theme/text.module.css";
import styles from "./Versions.module.css";

const VersionItem = ({
  row,
  isOpen,
  onOpen,
}: {
  row: VersionRow;
  isOpen: boolean;
  onOpen: () => void;
}): JSX.Element => (
  <ListItem
    lead={<Tile icon="history" tone={isOpen ? "brand" : "muted"} />}
    isOpen={isOpen}
    hasChevron={useProcesses().isPhone}
    onClick={onOpen}
  >
    <span class={text.row}>{`Versión ${row.version}`}</span>
    <span class={text.quiet}>{`${row.savedWhen} · ${row.savedBy}`}</span>
  </ListItem>
);

const Preview = ({ id, row }: { id: string; row: VersionRow }): JSX.Element => {
  const data = useLoaded(() => getVersion(id, row.version), [row.version]);
  if (!data) return <div class={styles.preview} />;
  return (
    <LazyCanvas key={row.version} xml={data.version.xml} mode="view" class={styles.preview}>
      <Pill
        tone="brand"
        icon="history"
        class={styles.label}
      >{`Versión ${row.version} · ${row.savedWhen}`}</Pill>
    </LazyCanvas>
  );
};

const NoVersions = (): JSX.Element => (
  <Empty icon="history" title="Sin versiones anteriores" class={styles.none}>
    <p class={text.quiet}>Este diagrama todavía no tiene versiones anteriores.</p>
  </Empty>
);

const Body = ({
  id,
  rows,
  chosen,
  onChoose,
}: {
  id: string;
  rows: VersionRow[];
  chosen: VersionRow | null;
  onChoose: (row: VersionRow | null) => void;
}): JSX.Element => {
  const isPhone = useProcesses().isPhone;
  if (!rows.length) return <NoVersions />;
  const list = (
    <List class={styles.list}>
      {rows.map((row) => (
        <VersionItem
          key={row.version}
          row={row}
          isOpen={!isPhone && row.version === chosen?.version}
          onOpen={() => onChoose(row)}
        />
      ))}
    </List>
  );
  if (!isPhone)
    return (
      <div class={styles.versions}>
        {list}
        {chosen && <Preview id={id} row={chosen} />}
      </div>
    );
  return <div class={styles.phone}>{chosen ? <Preview id={id} row={chosen} /> : list}</div>;
};

// On the computer the newest is shown at once; on the phone, the list first and then the one chosen.
const useChosen = (
  rows: VersionRow[] | undefined,
): [VersionRow | null, VersionRow | null, (row: VersionRow | null) => void] => {
  const isPhone = useProcesses().isPhone;
  const [picked, setPicked] = useState<VersionRow | null>(null);
  const first = isPhone ? null : (rows?.[0] ?? null);
  return [picked ?? first, picked, setPicked];
};

// With versions, the list and the drawing side by side; without, just the sentence.
const widthOf = (rows: VersionRow[] | undefined): number => (rows?.length ? 920 : 480);

const Versions = ({ id, name }: { id: string; name: string }): JSX.Element => {
  const store = useProcesses();
  const rows = useLoaded(async () => (await listVersions(id)).versions, [id]);
  const [chosen, picked, setPicked] = useChosen(rows);
  const onBack = picked && store.isPhone ? () => setPicked(null) : null;
  const foot = <VersionsFoot chosen={chosen} onBack={onBack} />;
  return (
    <Overlay
      title="Versiones anteriores"
      subtitle={name}
      icon="history"
      isIconDesktopOnly
      foot={foot}
      width={widthOf(rows)}
      onClose={() => (store.layer.value = null)}
    >
      {rows && <Body id={id} rows={rows} chosen={chosen} onChoose={setPicked} />}
    </Overlay>
  );
};

export const VersionsDialog = (): JSX.Element | null => {
  const store = useProcesses();
  const opened = store.opened.value;
  if (store.layer.value !== "versions" || !opened) return null;
  return <Versions id={opened.id} name={opened.name} />;
};
