// CU-20 RF-CF-04 RF-CF-09 RF-CF-10: the settings of the copies, at the side (computer) or as a page (phone); they save from
// its foot.
import type { JSX } from "preact";
import { Drawer } from "@modules/ui-kit/client/ui/index";
import { useBackup } from "../useBackup";
import { BackupSettings, SettingsFoot } from "./BackupSettings";

export const SettingsDrawer = (): JSX.Element => {
  const store = useBackup();
  return (
    <Drawer
      title="Ajustes de las copias"
      back="Copias de seguridad"
      foot={<SettingsFoot />}
      onClose={() => (store.isOpen.value = false)}
    >
      <BackupSettings />
    </Drawer>
  );
};
