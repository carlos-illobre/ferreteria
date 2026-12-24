// CU-20 RF-CF-04 RF-CF-10 RF-CF-12 RF-CF-20: everything of the copies, at the side (computer) or as a page (phone):
// its notices on top (RF-CF-13), the state, what is kept in Drive, the last operations and the settings, which save
// from its foot. In an environment without copies (RF-CF-23), its notices and why there are none.
import type { ComponentChildren, JSX } from "preact";
import { Drawer, GroupHead } from "@modules/ui-kit/client/ui/index";
import { PermissionNotices } from "@domain/PermissionNotices/PermissionNotices";
import { useBackup } from "../useBackup";
import { BackupSettings, SettingsFoot } from "./BackupSettings";
import { BackupState } from "./BackupState";
import { NoCopiesLine } from "./Connection";
import { KeptCopies } from "./KeptCopies";
import { RunList } from "./RunList";
import styles from "./BackupDrawer.module.css";

const Section = ({ title, children }: { title: string; children: ComponentChildren }): JSX.Element => (
  <section class={styles.section}>
    <GroupHead as="h3">{title}</GroupHead>
    {children}
  </section>
);

// Everything but the notices: the state, what is kept, the operations and the settings.
const Sections = (): JSX.Element => {
  const store = useBackup();
  if (store.data.value.connection === "noCopies")
    return (
      <Section title="Estado">
        <NoCopiesLine />
      </Section>
    );
  return (
    <>
      <Section title="Estado">
        <BackupState />
      </Section>
      <Section title="Se guardan en Google Drive">
        <KeptCopies />
      </Section>
      <Section title="Últimas operaciones">
        <RunList />
      </Section>
      {store.data.value.settings.length > 0 && (
        <Section title="Ajustes">
          <BackupSettings />
        </Section>
      )}
    </>
  );
};

export const BackupDrawer = (): JSX.Element => {
  const store = useBackup();
  const hasSettings = store.data.value.settings.length > 0;
  return (
    <Drawer
      title="Copias de seguridad"
      back="Administración"
      foot={hasSettings ? <SettingsFoot /> : undefined}
      onClose={() => (store.isOpen.value = false)}
    >
      <div class={styles.sections}>
        <PermissionNotices notices={store.data.value.notices} place="backups" />
        <Sections />
      </div>
    </Drawer>
  );
};
